'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { User } from '@/lib/types';
import { Trash2, UserPlus, ShieldCheck, Star } from 'lucide-react';

interface AdminPanelProps {
  currentUser: User;
}

export default function AdminPanel({ currentUser }: AdminPanelProps) {
  const [teamMembers, setTeamMembers] = useState<(User & { member_id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTeamMembers();
  }, []);

  const loadTeamMembers = async () => {
    const { data, error } = await supabase
      .from('team_members')
      .select(`
        id,
        user:users!team_members_user_id_fkey(*)
      `);

    if (!error) {
      const members = (data || [])
        .map((tm: any) => ({
          ...tm.user,
          member_id: tm.id,
        }))
        .filter((u: any) => u !== null);
      setTeamMembers(members);
    }
    setLoading(false);
  };

  const handleRemoveMember = async (memberId: string, userId: string) => {
    if (!confirm('هل أنت متأكد من طرد هذا العضو من الفريق؟')) return;

    if (userId === currentUser.id) {
      alert('لا يمكنك حذف نفسك!');
      return;
    }

    const { error } = await supabase
      .from('team_members')
      .delete()
      .eq('id', memberId);

    if (error) {
      alert('خطأ: ' + error.message);
    } else {
      loadTeamMembers();
    }
  };

  if (loading) return <div className="text-center py-4 animate-pulse text-orange-600 font-bold">جاري تحميل أعضاء الفريق...</div>;

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-orange-100 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-orange-400 p-6 text-white flex justify-between items-center">
        <div>
          <h2 className="text-xl font-black flex items-center gap-2">
            <ShieldCheck size={24} />
            إدارة الفريق (Lali Control)
          </h2>
          <p className="text-orange-100 text-xs mt-1">لديك الصلاحية لإدارة الأعضاء ومراقبة الشحيحة</p>
        </div>
        <button className="bg-white/20 hover:bg-white/30 p-2 rounded-full transition-all">
          <UserPlus size={20} />
        </button>
      </div>

      {/* Team List */}
      <div className="p-6">
        <div className="space-y-4">
          {teamMembers.map((member) => (
            <div
              key={member.id}
              className="group flex justify-between items-center p-4 bg-orange-50/50 hover:bg-orange-50 rounded-2xl border border-transparent hover:border-orange-200 transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 bg-orange-200 rounded-full flex items-center justify-center text-orange-700 font-bold shadow-sm">
                  {member.full_name?.charAt(0) || member.email?.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-800">
                      {member.full_name || member.email}
                    </span>
                    {member.email === 'andromidaa4@gmail.com' && (
                      <Star size={14} className="text-orange-500 fill-orange-500" />
                    )}
                  </div>
                  <p className="text-xs text-gray-500">{member.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {member.is_admin && (
                  <span className="px-2 py-1 bg-white text-orange-600 text-[10px] font-black rounded-md border border-orange-200 shadow-sm uppercase tracking-tighter">
                    Admin
                  </span>
                )}
                
                {member.id !== currentUser.id && (
                  <button
                    onClick={() => handleRemoveMember(member.member_id, member.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                    title="حذف العضو"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Stats Summary for Lali */}
        <div className="mt-8 pt-6 border-t border-gray-100 grid grid-cols-2 gap-4">
          <div className="bg-blue-50 p-4 rounded-2xl text-center">
            <p className="text-blue-600 text-[10px] font-bold uppercase mb-1">إجمالي الأعضاء</p>
            <p className="text-2xl font-black text-blue-900">{teamMembers.length}</p>
          </div>
          <div className="bg-green-50 p-4 rounded-2xl text-center">
            <p className="text-green-600 text-[10px] font-bold uppercase mb-1">حالة الفريق</p>
            <p className="text-sm font-black text-green-900 uppercase">Active</p>
          </div>
        </div>
      </div>
    </div>
  );
}