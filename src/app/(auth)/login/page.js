import Link from 'next/link';
import { signInAction, signUpAction } from './actions';

export const metadata = {
  title: 'Giriş / Kayıt',
};

export default async function LoginPage({ searchParams }) {
  const error = (await searchParams)?.error;
  const success = (await searchParams)?.success;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">CRM Giriş</h1>
        <p className="text-sm text-zinc-600">
          Devam etmek için giriş yapın veya yeni hesap oluşturun.
        </p>
      </div>

      {(error || success) && (
        <div className="mt-4 rounded-xl border px-4 py-3 text-sm">
          {error ? (
            <p className="text-red-700">{decodeURIComponent(error)}</p>
          ) : (
            <p className="text-emerald-700">{decodeURIComponent(success)}</p>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-6">
        <form action={signInAction} className="grid gap-3">
          <div>
            <label className="text-sm font-medium text-zinc-700">E-posta</label>
            <input
              name="email"
              type="email"
              required
              placeholder="ornek@mail.com"
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 outline-none focus:border-zinc-400"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-zinc-700">Şifre</label>
            <input
              name="password"
              type="password"
              required
              minLength={6}
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 outline-none focus:border-zinc-400"
            />
          </div>
          <button className="mt-2 inline-flex h-11 items-center justify-center rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800">
            Giriş yap
          </button>
        </form>

        <div className="h-px w-full bg-zinc-100" />

        <form action={signUpAction} className="grid gap-3">
          <div className="text-sm font-medium text-zinc-700">
            Yeni hesap oluştur
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              name="email"
              type="email"
              required
              placeholder="E-posta"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 outline-none focus:border-zinc-400"
            />
            <input
              name="password"
              type="password"
              required
              minLength={6}
              placeholder="Şifre (min 6)"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 outline-none focus:border-zinc-400"
            />
          </div>
          <button className="inline-flex h-11 items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-900 hover:bg-zinc-50">
            Kayıt ol
          </button>
        </form>
      </div>

      <p className="mt-6 text-xs text-zinc-500">
        Kurulum formu linkleri (paylaşılan) giriş gerektirmez.
      </p>

      <p className="mt-2 text-xs text-zinc-500">
        <Link href="/dashboard" className="underline">
          Dashboard
        </Link>{' '}
        (giriş yaptıysanız)
      </p>
    </div>
  );
}

