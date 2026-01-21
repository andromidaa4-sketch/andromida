export interface User {
  id: string;
  email: string;
  username?: string;
  full_name?: string;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface GoalHistory {
  id: string;
  goal_id: string | null;
  name: string;
  target_amount: number;
  achieved_at: string;
  created_at: string;
}

export interface GoalContributor {
  id: string;
  goal_history_id: string;
  user_id: string;
  contribution_type: 'late' | 'missed_task' | 'other';
  contribution_count: number;
  amount_contributed: number;
  created_at: string;
  user?: User;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  assigned_to: string;
  created_by: string;
  scheduled_at?: string;
  deadline?: string;
  status: 'pending' | 'in_progress' | 'finished' | 'overdue';
  proof_file_url?: string;
  proof_uploaded_at?: string;
  fine_amount: number;
  created_at: string;
  updated_at: string;
  assigned_user?: User;
  creator?: User;
}

export interface TeamMember {
  id: string;
  user_id: string;
  added_by: string;
  added_at: string;
  user?: User;
}

export interface LatenessRecord {
  id: string;
  user_id: string;
  task_id?: string;
  fine_amount: number;
  goal_id?: string;
  recorded_at: string;
  user?: User;
}
