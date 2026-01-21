'use client';

import { useEffect, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { Goal } from '@/lib/types';
import { playCoinSoundFallback } from '@/lib/utils/sound';

interface MoneyBagProps {
  goal: Goal;
  onComplete?: () => void;
}

export default function MoneyBag({ goal, onComplete }: MoneyBagProps) {
  const [prevAmount, setPrevAmount] = useState(goal.current_amount);
  const controls = useAnimation();

  const fillPercentage = goal.target_amount > 0 
    ? Math.min((goal.current_amount / goal.target_amount) * 100, 100) 
    : 0;

  // تشغيل الصوت واهتزاز الحقيبة عند إضافة المال
  useEffect(() => {
    if (goal.current_amount > prevAmount) {
      playCoinSoundFallback();
      // تأثير اهتزاز خفيف للحقيبة عند دخول المال
      controls.start({
        scale: [1, 1.1, 1],
        rotate: [0, -5, 5, 0],
        transition: { duration: 0.4 }
      });
    }
    setPrevAmount(goal.current_amount);
  }, [goal.current_amount, prevAmount, controls]);

  useEffect(() => {
    if (goal.current_amount >= goal.target_amount && goal.is_active && onComplete) {
      onComplete();
    }
  }, [goal.current_amount, goal.target_amount, goal.is_active, onComplete]);

  return (
    <div className="flex flex-col items-center justify-center p-4">
      <motion.div animate={controls} className="relative w-64 h-80 drop-shadow-2xl">
        <svg
          viewBox="0 0 200 250"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* قماش الحقيبة - الخلفية */}
          <path
            d="M60,60 C60,40 140,40 140,60 C140,80 180,100 180,180 C180,240 20,240 20,180 C20,100 60,80 60,60 Z"
            fill="#D2691E" /* لون بني قماشي */
            stroke="#8B4513"
            strokeWidth="4"
          />

          <defs>
            {/* قناع الحقيبة لقص السائل بداخله */}
            <clipPath id="bagClip">
              <path d="M60,60 C60,40 140,40 140,60 C140,80 180,100 180,180 C180,240 20,240 20,180 C20,100 60,80 60,60 Z" />
            </clipPath>
            
            {/* تدرج لوني للسائل (ذهبي/برتقالي) */}
            <linearGradient id="liquidGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFD700" />
              <stop offset="100%" stopColor="#FF8C00" />
            </linearGradient>
          </defs>

          {/* السائل الذهبي المتحرك */}
          <motion.g clipPath="url(#bagClip)">
            <motion.rect
              x="0"
              width="200"
              fill="url(#liquidGradient)"
              initial={{ height: 0, y: 240 }}
              animate={{ 
                height: `${fillPercentage}%`,
                y: 240 - (fillPercentage * 1.8) // تحريك السائل للأعلى
              }}
              transition={{ duration: 1.5, ease: "easeOut" }}
            />
            
            {/* تأثير الموجة في أعلى السائل */}
            <motion.path
              d="M0,0 Q50,-10 100,0 T200,0 L200,20 L0,20 Z"
              fill="#FFD700"
              animate={{
                x: [-10, 10, -10],
                transition: { repeat: Infinity, duration: 2, ease: "linear" }
              }}
              style={{ y: 240 - (fillPercentage * 1.8) - 10 }}
            />
          </motion.g>

          {/* حبل الحقيبة في الأعلى */}
          <path
            d="M60,75 Q100,90 140,75"
            fill="none"
            stroke="#5D2E0A"
            strokeWidth="6"
            strokeLinecap="round"
          />
          
          {/* علامة العملة على الحقيبة */}
          <text 
            x="100" y="160" 
            textAnchor="middle" 
            className="text-4xl font-black fill-yellow-900/20 pointer-events-none"
            style={{ fontSize: '40px' }}
          >
            $
          </text>
        </svg>

        {/* الأرقام في منتصف الحقيبة */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pt-10 pointer-events-none">
          <motion.div 
            key={goal.current_amount}
            initial={{ scale: 1.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-3xl font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]"
          >
            {goal.current_amount.toLocaleString()}
          </motion.div>
          <div className="text-[10px] font-bold text-white/80 uppercase">DZD</div>
        </div>
      </motion.div>

      {/* تفاصيل الهدف أسفل الحقيبة */}
      <div className="mt-6 text-center bg-white/50 backdrop-blur-sm p-4 rounded-2xl shadow-inner border border-white">
        <h2 className="text-xl font-black text-blue-900 uppercase tracking-tight">{goal.name}</h2>
        <div className="flex items-center gap-2 mt-1">
          <div className="h-2 w-32 bg-gray-200 rounded-full overflow-hidden">
             <motion.div 
               className="h-full bg-orange-500" 
               initial={{ width: 0 }}
               animate={{ width: `${fillPercentage}%` }}
             />
          </div>
          <span className="text-xs font-bold text-orange-600">{fillPercentage.toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
}