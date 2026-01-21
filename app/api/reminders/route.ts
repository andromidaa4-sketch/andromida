import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Get tasks with deadlines in the next hour
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    const { data: tasks, error } = await supabase
      .from('tasks')
      .select(`
        *,
        assigned_user:users!tasks_assigned_to_fkey(id, email, full_name, username)
      `)
      .eq('status', 'pending')
      .lte('deadline', oneHourLater.toISOString())
      .gte('deadline', now.toISOString());

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Generate WhatsApp links for each task
    const reminders = (tasks || []).map((task: any) => {
      const deadlineDate = new Date(task.deadline);
      const message = encodeURIComponent(
        `Reminder: You have a task deadline in 1 hour! Zeyyar Ro7k!\n\n` +
        `Task: ${task.title}\n` +
        `Deadline: ${deadlineDate.toLocaleString()}`
      );

      // Try to get phone number from user (you may need to add this field)
      // For now, we'll use a placeholder or email-based approach
      const phoneNumber = task.assigned_user?.phone || '213000000000'; // Default Algerian format
      const whatsappLink = `https://wa.me/${phoneNumber}?text=${message}`;

      return {
        task_id: task.id,
        user_id: task.assigned_to,
        user_name: task.assigned_user?.full_name || task.assigned_user?.email,
        deadline: task.deadline,
        whatsapp_link: whatsappLink,
        message: decodeURIComponent(message),
      };
    });

    return NextResponse.json({ reminders, count: reminders.length });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST endpoint to manually trigger reminders (for cron jobs)
export async function POST(request: NextRequest) {
  try {
    const { authorization } = request.headers;
    
    // Simple auth check (you should use a proper API key)
    if (authorization !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const response = await GET(request);
    const data = await response.json();

    // Here you would integrate with WhatsApp API (Twilio, Meta, etc.)
    // For now, we return the links that can be used manually or by a service
    
    return NextResponse.json({
      success: true,
      reminders_sent: data.count,
      reminders: data.reminders,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
