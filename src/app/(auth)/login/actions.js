'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

function safeErrorParam(message) {
  return encodeURIComponent(message || 'İşlem başarısız.');
}

export async function signInAction(formData) {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/login?error=${safeErrorParam(error.message)}`);
  }

  redirect('/dashboard');
}

export async function signUpAction(formData) {
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signUp({ email, password });

  if (error) {
    redirect(`/login?error=${safeErrorParam(error.message)}`);
  }

  // Email confirmation açık olabilir; başarılı olunca giriş ekranına dönelim.
  redirect('/login?success=Hesabınız oluşturuldu. Giriş yapabilirsiniz.');
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}

