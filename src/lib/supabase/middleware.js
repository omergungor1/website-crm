import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

export function createSupabaseMiddlewareClient(request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

  if (!url || !key) {
    return { supabase: null, response: NextResponse.next({ request }) };
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  return { supabase, response };
}

export async function updateSupabaseSession(request) {
  const { supabase, response } = createSupabaseMiddlewareClient(request);
  if (!supabase) return response;

  // Session refresh / cookie sync
  await supabase.auth.getUser();

  return response;
}

