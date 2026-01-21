'use client';

import { useState, useEffect } from 'react';
import { Task, User } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';
import { format, differenceInHours, differenceInMinutes } from 'date-fns';
import { Upload, CheckCircle, Clock, MessageCircle, AlertCircle } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  currentUser: User;
  onUpdate: () => void;
}

export default function TaskCard({ task, currentUser, onUpdate }: TaskCardProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [isUrgent, setIsUrgent] = useState(false);

  const canEdit = task.assigned_to === currentUser.id || task.created_by === currentUser.id;

  // حساب العد التنازلي
  useEffect(() => {
    if (task.status === 'finished' || !task.deadline) return;

    const calculateTimeLeft = () => {
      const now = new Date();
      const deadline = new Date(task.deadline!);
      const diffHours = differenceInHours(deadline, now);
      const diffMinutes = differenceInMinutes(deadline, now) % 60;

      if (diffHours < 0) {
        setTimeLeft('انتهى الوقت');
        setIsUrgent(true);
      } else {
        setTimeLeft(`${diffHours}س ${diffMinutes}د`);
        // إذا بقي أقل من ساعتين، يصبح عاجلاً
        setIsUrgent(diffHours < 2);
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 60000); // تحديث كل دقيقة
    return () => clearInterval(timer);
  }, [task.deadline, task.status]);

  // إرسال تذكير واتساب
  const sendWhatsAppReminder = () => {
    const text = `🚨 تذكير: مهمة "${task.title}" ينتهي وقتها قريباً! زيّر روحك!`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. التحقق من الحجم (10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setUploadError('حجم الملف كبير جداً (أقصى حد 10MB)');
      return;
    }

    setUploading(true);
    setUploadError('');

    try {
      const fileExt = file.name.split('.').pop();
      const timestamp = Date.now();
      const fileName = `${task.id}_${currentUser.id}_${timestamp}.${fileExt}`;
      const filePath = `${fileName}`;

      // 2. الرفع إلى Supabase
      const { error: uploadError } = await supabase.storage
        .from('proofs') // تأكد أن الـ Bucket اسمه proofs
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('proofs')
        .getPublicUrl(filePath);

      // 3. تحديث البيانات
      const { error: updateError } = await supabase
        .from('tasks')
        .update({
          proof_file_url: publicUrl,
          proof_uploaded_at: new Date().toISOString(),
          status: 'finished',
        })
        .eq('id', task.id);

      if (updateError) throw updateError;

      onUpdate();
    } catch (err: any) {
      console.error('Upload error:', err);
      setUploadError('فشل الرفع، حاول مرة أخرى.');
    } finally {
      setUploading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'finished': return 'bg-green-100 text-green-800 border-green-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'overdue': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm p-5 border-l-4 transition-all hover:shadow-md ${
      task.status === 'finished' ? 'border-l-green-500' : isUrgent ? 'border-l-red-500 animate-pulse-border' : 'border-l-blue-500'
    }`}>
      
      {/* Header */}
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            {task.title}
            {isUrgent && task.status !== 'finished' && (
              <AlertCircle size={16} className="text-red-500 animate-bounce" />
            )}
          </h3>
          <p className="text-gray-500 text-sm mt-1">{task.description}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(task.status)}`}>
          {task.status === 'finished' ? 'مكتملة' : task.status === 'overdue' ? 'متأخرة' : 'جارية'}
        </span>
      </div>

      {/* Meta Data & Timer */}
      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4 bg-gray-50 p-3 rounded-lg">
        {task.deadline && (
          <div className={`flex items-center gap-1 font-medium ${isUrgent && task.status !== 'finished' ? 'text-red-600' : ''}`}>
            <Clock size={16} />
            <span>{format(new Date(task.deadline), 'PP p')}</span>
            {task.status !== 'finished' && timeLeft && (
              <span className="bg-white px-2 py-0.5 rounded border ml-2 shadow-sm">
                (باقي: {timeLeft})
              </span>
            )}
          </div>
        )}
        
        {/* WhatsApp Button */}
        {task.status !== 'finished' && (
          <button 
            onClick={sendWhatsAppReminder}
            className="flex items-center gap-1 text-green-600 hover:text-green-700 font-bold ml-auto bg-green-50 px-3 py-1 rounded-full border border-green-200 hover:bg-green-100 transition-colors"
          >
            <MessageCircle size={16} />
            <span>تذكير</span>
          </button>
        )}
      </div>

      {/* Upload Section */}
      {canEdit && task.status !== 'finished' && (
        <div className="mt-4 pt-4 border-t border-dashed border-gray-200">
          <label className="block text-sm font-bold text-gray-700 mb-2">
            إثبات العمل (صورة/PDF)
          </label>
          
          <div className="relative">
            <input
              type="file"
              onChange={handleFileUpload}
              disabled={uploading}
              accept="image/*,application/pdf"
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-full file:border-0
                file:text-sm file:font-semibold
                file:bg-orange-50 file:text-orange-700
                hover:file:bg-orange-100
                cursor-pointer border border-gray-200 rounded-lg"
            />
          </div>

          {uploading && (
            <div className="mt-2 text-sm text-orange-600 flex items-center gap-2">
              <div className="animate-spin h-4 w-4 border-2 border-orange-500 border-t-transparent rounded-full"></div>
              جاري الرفع...
            </div>
          )}
          
          {uploadError && (
            <p className="mt-2 text-xs text-red-600 font-medium bg-red-50 p-2 rounded">{uploadError}</p>
          )}
        </div>
      )}

      {/* Proof Display */}
      {task.proof_file_url && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex justify-between items-center">
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle size={18} />
            <span className="font-bold text-sm">تم رفع الإثبات</span>
          </div>
          <a
            href={task.proof_file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm bg-white text-green-600 px-3 py-1 rounded border border-green-200 hover:shadow-sm transition-all font-medium"
          >
            عرض الملف 📎
          </a>
        </div>
      )}

      {/* Fine Display */}
      {task.fine_amount > 0 && (
        <div className="mt-3 text-center p-2 bg-red-50 text-red-700 font-bold rounded-lg border border-red-100 text-sm">
          💸 غرامة: {task.fine_amount} دج
        </div>
      )}
    </div>
  );
}