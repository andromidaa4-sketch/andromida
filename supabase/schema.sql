-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  username TEXT UNIQUE,
  full_name TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Goals table
CREATE TABLE IF NOT EXISTS public.goals (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  target_amount DECIMAL(10, 2) NOT NULL,
  current_amount DECIMAL(10, 2) DEFAULT 0 NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES public.users(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Goals History table (for completed goals)
CREATE TABLE IF NOT EXISTS public.goals_history (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  goal_id UUID REFERENCES public.goals(id),
  name TEXT NOT NULL,
  target_amount DECIMAL(10, 2) NOT NULL,
  achieved_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Goal Contributors table (tracks who contributed to each goal)
CREATE TABLE IF NOT EXISTS public.goal_contributors (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  goal_history_id UUID REFERENCES public.goals_history(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  contribution_type TEXT NOT NULL, -- 'late', 'missed_task', 'other'
  contribution_count INTEGER DEFAULT 1,
  amount_contributed DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Tasks table
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES public.users(id) NOT NULL,
  created_by UUID REFERENCES public.users(id) NOT NULL,
  scheduled_at TIMESTAMP WITH TIME ZONE,
  deadline TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'finished', 'overdue')),
  proof_file_url TEXT,
  proof_uploaded_at TIMESTAMP WITH TIME ZONE,
  fine_amount DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Team Members table
CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  added_by UUID REFERENCES public.users(id),
  added_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  UNIQUE(user_id)
);

-- Lateness records
CREATE TABLE IF NOT EXISTS public.lateness_records (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.users(id) NOT NULL,
  task_id UUID REFERENCES public.tasks(id),
  fine_amount DECIMAL(10, 2) NOT NULL,
  goal_id UUID REFERENCES public.goals(id),
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goal_contributors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lateness_records ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Users can view all users" ON public.users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Only admins can update admin status" ON public.users FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = TRUE)
);

-- RLS Policies for goals
CREATE POLICY "Everyone can view active goals" ON public.goals FOR SELECT USING (true);
CREATE POLICY "Only admins can insert goals" ON public.goals FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = TRUE)
);
CREATE POLICY "Only admins can update goals" ON public.goals FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = TRUE)
);

-- RLS Policies for goals_history
CREATE POLICY "Everyone can view goals history" ON public.goals_history FOR SELECT USING (true);

-- RLS Policies for goal_contributors
CREATE POLICY "Everyone can view goal contributors" ON public.goal_contributors FOR SELECT USING (true);

-- RLS Policies for tasks
CREATE POLICY "Users can view all tasks" ON public.tasks FOR SELECT USING (true);
CREATE POLICY "Users can create tasks" ON public.tasks FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Users can update own tasks or assigned tasks" ON public.tasks FOR UPDATE USING (
  auth.uid() = assigned_to OR auth.uid() = created_by
);

-- RLS Policies for team_members
CREATE POLICY "Everyone can view team members" ON public.team_members FOR SELECT USING (true);
CREATE POLICY "Only admins can add team members" ON public.team_members FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = TRUE)
);
CREATE POLICY "Only admins can remove team members" ON public.team_members FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = TRUE)
);

-- RLS Policies for lateness_records
CREATE POLICY "Everyone can view lateness records" ON public.lateness_records FOR SELECT USING (true);
CREATE POLICY "Users can create lateness records" ON public.lateness_records FOR INSERT WITH CHECK (true);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goals_updated_at BEFORE UPDATE ON public.goals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON public.tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to handle goal completion
CREATE OR REPLACE FUNCTION handle_goal_completion()
RETURNS TRIGGER AS $$
DECLARE
  v_goal_history_id UUID;
BEGIN
  -- Check if goal is completed
  IF NEW.current_amount >= NEW.target_amount AND NEW.is_active = TRUE THEN
    -- Move to history
    INSERT INTO public.goals_history (goal_id, name, target_amount)
    VALUES (NEW.id, NEW.name, NEW.target_amount)
    RETURNING id INTO v_goal_history_id;
    
    -- Record contributors from recent lateness records
    INSERT INTO public.goal_contributors (goal_history_id, user_id, contribution_type, contribution_count, amount_contributed)
    SELECT 
      v_goal_history_id,
      user_id,
      'late',
      COUNT(*),
      SUM(fine_amount)
    FROM public.lateness_records
    WHERE goal_id = NEW.id
    GROUP BY user_id;
    
    -- Reset current amount and deactivate goal
    NEW.current_amount := 0;
    NEW.is_active := FALSE;
  END IF;
  
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for goal completion
CREATE TRIGGER check_goal_completion
  BEFORE UPDATE ON public.goals
  FOR EACH ROW
  EXECUTE FUNCTION handle_goal_completion();
