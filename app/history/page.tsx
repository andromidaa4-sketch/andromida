'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { GoalHistory, GoalContributor } from '@/lib/types';
import Link from 'next/link';

export default function HistoryPage() {
  const [history, setHistory] = useState<(GoalHistory & { contributors: GoalContributor[] })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();

    // Real-time subscription
    const subscription = supabase
      .channel('history-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'goals_history',
        },
        () => {
          loadHistory();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadHistory = async () => {
    // Load goals history
    const { data: historyData, error: historyError } = await supabase
      .from('goals_history')
      .select('*')
      .order('achieved_at', { ascending: false });

    if (historyError) {
      console.error('Error loading history:', historyError);
      setLoading(false);
      return;
    }

    // Load contributors for each goal
    const historyWithContributors = await Promise.all(
      (historyData || []).map(async (goal) => {
        const { data: contributors, error: contributorsError } = await supabase
          .from('goal_contributors')
          .select(`
            *,
            user:users!goal_contributors_user_id_fkey(id, email, full_name, username)
          `)
          .eq('goal_history_id', goal.id);

        if (contributorsError) {
          console.error('Error loading contributors:', contributorsError);
        }

        return {
          ...goal,
          contributors: (contributors || []).map((c: any) => ({
            ...c,
            user: c.user,
          })),
        };
      })
    );

    setHistory(historyWithContributors);
    setLoading(false);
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
            <Link href="/" className="text-2xl font-bold text-orange-600">
              Zeyyar Ro7k
            </Link>
            <div className="flex gap-4">
              <Link href="/" className="text-sm text-gray-600 hover:text-orange-600">
                Dashboard
              </Link>
              <Link href="/tasks" className="text-sm text-gray-600 hover:text-orange-600">
                Tasks
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold mb-8">Achieved Goals</h1>

        {history.length === 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <p className="text-gray-500 text-lg">No goals achieved yet. Keep working!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {history.map((goal) => (
              <div
                key={goal.id}
                className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-orange-500"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">{goal.name}</h2>
                    <p className="text-lg text-orange-600 font-semibold mt-1">
                      {goal.target_amount.toLocaleString()} DZD
                    </p>
                  </div>
                  <div className="text-sm text-gray-500">
                    Achieved: {new Date(goal.achieved_at).toLocaleDateString()}
                  </div>
                </div>

                {goal.contributors.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <h3 className="text-lg font-semibold text-gray-700 mb-3">
                      Funded by:
                    </h3>
                    <div className="space-y-2">
                      {goal.contributors.map((contributor) => (
                        <div
                          key={contributor.id}
                          className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                        >
                          <div>
                            <span className="font-medium text-gray-800">
                              {contributor.user?.full_name || 
                               contributor.user?.email || 
                               'Unknown User'}
                            </span>
                            <span className="text-sm text-gray-600 ml-2">
                              ({contributor.contribution_type === 'late' 
                                ? `Late ${contributor.contribution_count} time${contributor.contribution_count > 1 ? 's' : ''}`
                                : contributor.contribution_type === 'missed_task'
                                ? `Missed ${contributor.contribution_count} task${contributor.contribution_count > 1 ? 's' : ''}`
                                : 'Other'})
                            </span>
                          </div>
                          <span className="font-semibold text-orange-600">
                            {contributor.amount_contributed.toLocaleString()} DZD
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-semibold text-gray-800">
                          Total Contributions:
                        </span>
                        <span className="text-xl font-bold text-orange-600">
                          {goal.contributors.reduce(
                            (sum, c) => sum + Number(c.amount_contributed),
                            0
                          ).toLocaleString()} DZD
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
