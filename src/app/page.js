import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export default function Home() {
  // Middleware zaten koruyor; yine de server-side net yönlendirme.
  return <RootRedirect />;
}

async function RootRedirect() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  redirect(user ? '/dashboard' : '/login');
}
