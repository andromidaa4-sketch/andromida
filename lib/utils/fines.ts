import { supabase } from '../supabase/client';

/**
 * Record a fine for a late or missed task
 * This automatically adds the fine amount to the active goal
 */
export async function recordFine(
  userId: string,
  taskId: string,
  fineAmount: number,
  reason: 'late' | 'missed_task' | 'other' = 'late'
): Promise<void> {
  try {
    // Get active goal
    const { data: activeGoal, error: goalError } = await supabase
      .from('goals')
      .select('id')
      .eq('is_active', true)
      .single();

    if (goalError || !activeGoal) {
      throw new Error('No active goal found');
    }

    // Record the lateness
    const { error: recordError } = await supabase
      .from('lateness_records')
      .insert({
        user_id: userId,
        task_id: taskId,
        fine_amount: fineAmount,
        goal_id: activeGoal.id,
      });

    if (recordError) throw recordError;

    // Update goal current amount
    const { data: goal, error: updateError } = await supabase
      .from('goals')
      .select('current_amount')
      .eq('id', activeGoal.id)
      .single();

    if (updateError) throw updateError;

    const { error: amountError } = await supabase
      .from('goals')
      .update({
        current_amount: (goal.current_amount || 0) + fineAmount,
      })
      .eq('id', activeGoal.id);

    if (amountError) throw amountError;

    // Update task fine amount
    await supabase
      .from('tasks')
      .update({ fine_amount: fineAmount })
      .eq('id', taskId);
  } catch (error) {
    console.error('Error recording fine:', error);
    throw error;
  }
}

/**
 * Check for overdue tasks and automatically record fines
 */
export async function checkOverdueTasks(): Promise<void> {
  try {
    const now = new Date();

    // Find overdue tasks that haven't been fined yet
    const { data: overdueTasks, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('status', 'pending')
      .lt('deadline', now.toISOString())
      .is('fine_amount', null);

    if (error) throw error;

    // Record fines for each overdue task
    for (const task of overdueTasks || []) {
      const fineAmount = 1000; // Default fine amount - adjust as needed
      await recordFine(task.assigned_to, task.id, fineAmount, 'late');
      
      // Mark task as overdue
      await supabase
        .from('tasks')
        .update({ status: 'overdue' })
        .eq('id', task.id);
    }
  } catch (error) {
    console.error('Error checking overdue tasks:', error);
    throw error;
  }
}
