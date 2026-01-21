import { supabase } from '../supabase/client';
import { User } from '../types';

// البريد الإلكتروني الحقيقي للمسؤول لالي
const ADMIN_EMAIL = 'andromidaa4@gmail.com'; 
const ADMIN_USERNAME = 'lali'; 

export async function isAdmin(userId?: string): Promise<boolean> {
  if (!userId) return false;
  
  const { data: user, error } = await supabase
    .from('users')
    .select('email, username, is_admin')
    .eq('id', userId)
    .single();

  if (error || !user) return false;

  // التحقق مما إذا كان المستخدم هو لالي (عن طريق البريد) أو لديه علامة مسؤول
  return (
    user.is_admin === true ||
    user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

export async function getCurrentUser(): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error || !data) return null;
  return data as User;
}

export async function ensureAdminUser(userId: string, email: string, username?: string): Promise<void> {
  const isLali = email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  if (isLali) {
    // التأكد دائماً أن لالي لديه صلاحية Admin في قاعدة البيانات
    await supabase
      .from('users')
      .upsert({
        id: userId,
        email,
        username: username || 'lali',
        is_admin: true,
      }, {
        onConflict: 'id',
      });
  }
}