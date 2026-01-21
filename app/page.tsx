'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Goal, User, Task } from '@/lib/types';
import { isAdmin, getCurrentUser } from '@/lib/utils/admin';
import MoneyBag from '@/components/MoneyBag';
import GoalCompletionModal from '@/components/GoalCompletionModal';
import SetGoalModal from '@/components/SetGoalModal';
import TaskCard from '@/components/TaskCard';
import AdminPanel from '@/components/AdminPanel';
import Link from 'next/link';

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isUserAdmin, setIsUserAdmin] = useState(false);
  const [activeGoal, setActiveGoal] = useState<Goal | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [showSetGoalModal, setShowSetGoalModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
    loadActiveGoal();
    loadTasks();

    // Real-time subscription for goals
    const goalSubscription = supabase
      .channel('goals-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'goals',
        },
        () => {
          loadActiveGoal();
        }
      )
      .subscribe();

    // Real-time subscription for tasks
    const taskSubscription = supabase
      .channel('tasks-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
        },
        () => {
          loadTasks();
        }
      )
      .subscribe();

    return () => {
      goalSubscription.unsubscribe();
      taskSubscription.unsubscribe();
    };
  }, []);

  const loadUser = async () => {
    const user = await getCurrentUser();
    setCurrentUser(user);
    if (user) {
      const admin = await isAdmin(user.id);
      setIsUserAdmin(admin);
    }
  };

  const loadActiveGoal = async () => {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('is_active', true)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error loading goal:', error);
    } else {
      setActiveGoal(data);
    }
  };

  const loadTasks = async () => {
    const { data, error } = await supabase
      .from('tasks')
      .select(`
        *,
        assigned_user:users!tasks_assigned_to_fkey(id, email, full_name, username),
        creator:users!tasks_created_by_fkey(id, email, full_name, username)
      `)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('Error loading tasks:', error);
    } else {
      setTasks(data || []);
    }
    setLoading(false);
  };

  const handleGoalComplete = () => {
    setShowCompletionModal(true);
  };

  const handleSetNextGoal = () => {
    setShowCompletionModal(false);
    setShowSetGoalModal(true);
  };

  const handleGoalUpdated = () => {
    loadActiveGoal();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-2xl font-bold text-orange-600">Zeyyar Ro7k</h1>
            <div className="flex gap-4 items-center">
              {currentUser && (
                <span className="text-sm text-gray-600">
                  {currentUser.full_name || currentUser.email}
                  {isUserAdmin && (
                    <span className="ml-2 px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded">
                      Admin
                    </span>
                  )}
                </span>
              )}
              <Link
                href="/history"
                className="text-sm text-gray-600 hover:text-orange-600"
              >
                History
              </Link>
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  window.location.href = '/login';
                }}
                className="text-sm text-gray-600 hover:text-orange-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Money Bag Section */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          {activeGoal ? (
            <>
              <MoneyBag
                goal={activeGoal}
                onComplete={handleGoalComplete}
              />
              {isUserAdmin && (
                <div className="mt-4 text-center">
                  <button
                    onClick={() => setShowSetGoalModal(true)}
                    className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                  >
                    Update Goal
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600 mb-4">No active goal set</p>
              {isUserAdmin && (
                <button
                  onClick={() => setShowSetGoalModal(true)}
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                >
                  Set Goal
                </button>
              )}
            </div>
          )}
        </div>

        {/* Tasks Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Recent Tasks</h2>
              <Link
                href="/tasks"
                className="text-sm text-orange-600 hover:text-orange-800"
              >
                View All
              </Link>
            </div>
            <div className="space-y-4">
              {tasks.length > 0 ? (
                tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    currentUser={currentUser!}
                    onUpdate={loadTasks}
                  />
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">No tasks yet</p>
              )}
            </div>
          </div>

          {/* Admin Panel */}
        {isUserAdmin && (
          <div className="mb-8">
            <AdminPanel currentUser={currentUser!} />
          </div>
        )}

        {/* Stats Section */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4">Statistics</h2>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Tasks</span>
                <span className="font-semibold">{tasks.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Completed</span>
                <span className="font-semibold text-green-600">
                  {tasks.filter(t => t.status === 'finished').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Pending</span>
                <span className="font-semibold text-yellow-600">
                  {tasks.filter(t => t.status === 'pending').length}
                </span>
              </div>
              {activeGoal && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Goal Progress</span>
                  <span className="font-semibold text-orange-600">
                    {((activeGoal.current_amount / activeGoal.target_amount) * 100).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {showCompletionModal && activeGoal && (
        <GoalCompletionModal
          goal={activeGoal}
          onClose={() => setShowCompletionModal(false)}
          onSetNextGoal={handleSetNextGoal}
        />
      )}

      {showSetGoalModal && (
        <SetGoalModal
          isOpen={showSetGoalModal}
          onClose={() => setShowSetGoalModal(false)}
          onSuccess={handleGoalUpdated}
        />
      )}
    </div>
  );
}
