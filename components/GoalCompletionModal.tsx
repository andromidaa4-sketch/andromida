'use client';

import { useEffect, useState } from 'react';
import Confetti from 'react-confetti';
import { Goal } from '@/lib/types';

interface GoalCompletionModalProps {
  goal: Goal;
  onClose: () => void;
  onSetNextGoal: () => void;
}

export default function GoalCompletionModal({ 
  goal, 
  onClose, 
  onSetNextGoal 
}: GoalCompletionModalProps) {
  const [showConfetti, setShowConfetti] = useState(true);
  const [windowSize, setWindowSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    const timer = setTimeout(() => setShowConfetti(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {showConfetti && (
        <Confetti
          width={windowSize.width}
          height={windowSize.height}
          recycle={false}
          numberOfPieces={500}
        />
      )}
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 shadow-2xl">
          <div className="text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">
              Congratulations!
            </h2>
            <p className="text-lg text-gray-600 mb-4">
              You've reached the goal:
            </p>
            <div className="bg-orange-100 rounded-lg p-4 mb-6">
              <p className="text-2xl font-semibold text-orange-800">
                {goal.name}
              </p>
              <p className="text-lg text-orange-600 mt-2">
                {goal.target_amount.toLocaleString()} DZD
              </p>
            </div>
            <p className="text-gray-700 mb-6">
              This goal has been moved to your achievements history!
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={onSetNextGoal}
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 px-6 rounded-lg transition-colors"
              >
                Set Next Goal
              </button>
              <button
                onClick={onClose}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-6 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
