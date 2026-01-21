import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * This endpoint is designed to be called by a cron job service
 * (e.g., Vercel Cron, GitHub Actions, or external cron service)
 * 
 * It checks for tasks with deadlines in the next hour and generates
 * WhatsApp reminder links.
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = await createClient();
    
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    const { data: tasks, error } = await supabase
      .from('tasks')
      .select(`
        *,
        assigned_user:users!tasks_assigned_to_fkey(id, email, full_name, username)
      `)
      .in('status', ['pending', 'in_progress'])
      .lte('deadline', oneHourLater.toISOString())
      .gte('deadline', now.toISOString());

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const reminders = (tasks || []).map((task: any) => {
      const message = encodeURIComponent(
        `⏰ Reminder: You have a task deadline in 1 hour! Zeyyar Ro7k!\n\n` +
        `📋 Task: ${task.title}\n` +
        `⏳ Deadline: ${new Date(task.deadline).toLocaleString()}\n` +
        `🔗 View: ${process.env.NEXT_PUBLIC_APP_URL || 'https://zeyyar.app'}/tasks`
      );

      // Note: You'll need to add a phone_number field to users table
      // For now, this is a placeholder structure
      const phoneNumber = task.assigned_user?.phone_number || null;
      
      return {
        task_id: task.id,
        user_id: task.assigned_to,
        user_name: task.assigned_user?.full_name || task.assigned_user?.email,
        deadline: task.deadline,
        whatsapp_link: phoneNumber 
          ? `https://wa.me/${phoneNumber}?text=${message}`
          : null,
        message: decodeURIComponent(message),
      };
    });

    // Log reminders (in production, you'd send these via WhatsApp API)
    console.log('Reminders generated:', reminders);

    return NextResponse.json({
      success: true,
      timestamp: now.toISOString(),
      reminders_count: reminders.length,
      reminders,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
