import Link from 'next/link';
import { signOutAction } from '@/app/(auth)/login/actions';
import { getCurrentUser } from '@/lib/current-user';
import { isAdminUser } from '@/lib/authz';

export default async function AppLayout({ children }) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-zinc-950"
            >
              Website CRM
            </Link>
            {user && (
              <span className="hidden text-xs text-zinc-500 sm:inline">
                {user.email}
                {isAdminUser(user) ? ' (admin)' : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded-xl px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100"
            >
              Panel
            </Link>
            <form action={signOutAction}>
              <button className="rounded-xl bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800">
                Çıkış
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

