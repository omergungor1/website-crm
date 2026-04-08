import { createSupabaseMiddlewareClient } from '@/lib/supabase/middleware';
import { NextResponse } from 'next/server';

export async function middleware(request) {
  const { supabase, response } = createSupabaseMiddlewareClient(request);

  const pathname = request.nextUrl.pathname;

  const isPublicRoute =
    pathname === '/login' ||
    pathname.startsWith('/install/') ||
    pathname.startsWith('/auth/');

  if (!supabase) return response;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (user && pathname === '/login') {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    /*
      Tüm sayfalar için session güncelle, fakat statik dosyaları hariç tut.
    */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};

