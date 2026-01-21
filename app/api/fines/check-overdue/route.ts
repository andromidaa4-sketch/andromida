import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * API endpoint to check for overdue tasks and record fines
 * Can be called by a cron job or manually
 */
export async function POST(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = await createClient();
    const now = new Date();

    // Find overdue tasks
    const { data: overdueTasks, error } = await supabase
      .from('tasks')
      .select('*')
      .in('status', ['pending', 'in_progress'])
      .lt('deadline', now.toISOString())
      .is('fine_amount', null);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Get active goal
    const { data: activeGoal, error: goalError } = await supabase
      .from('goals')
      .select('id, current_amount')
      .eq('is_active', true)
      .single();

    if (goalError || !activeGoal) {
      return NextResponse.json(
        { error: 'No active goal found', processed: 0 },
        { status: 400 }
      );
    }

    const fineAmount = 1000; // Default fine - adjust as needed
    let totalFines = 0;

    // Process each overdue task
    for (const task of overdueTasks || []) {
      // Record lateness
      await supabase.from('lateness_records').insert({
        user_id: task.assigned_to,
        task_id: task.id,
        fine_amount: fineAmount,
        goal_id: activeGoal.id,
      });

      // Update task
      await supabase
        .from('tasks')
        .update({
          status: 'overdue',
          fine_amount: fineAmount,
        })
        .eq('id', task.id);

      totalFines += fineAmount;
    }

    // Update goal amount
    if (totalFines > 0) {
      await supabase
        .from('goals')
        .update({
          current_amount: (activeGoal.current_amount || 0) + totalFines,
        })
        .eq('id', activeGoal.id);
    }

    return NextResponse.json({
      success: true,
      processed: overdueTasks?.length || 0,
      total_fines: totalFines,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
