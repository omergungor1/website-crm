import Link from 'next/link';
import { getCurrentUser } from '@/lib/current-user';
import { listProjectsForUser } from '@/lib/data/projects';
import { createProjectAction } from './actions';
import { paymentStatusLabelTr } from '@/lib/payment-status';

export const metadata = {
  title: 'Dashboard',
};

export default async function DashboardPage({ searchParams }) {
  const user = await getCurrentUser();
  const projects = user ? await listProjectsForUser(user) : [];

  const error = (await searchParams)?.error;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Projelerini yönet, kurulum formu paylaş, domain bağla ve güncelleme
            taleplerini topla.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-3">
          <form action={createProjectAction} className="grid gap-2 sm:flex sm:gap-2">
            <input
              name="name"
              required
              placeholder="+ Yeni Site (Proje adı)"
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400 sm:w-64"
            />
            <input
              name="description"
              placeholder="Açıklama (opsiyonel)"
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400 sm:w-72"
            />
            <button className="h-11 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800">
              Oluştur
            </button>
          </form>
          {error && (
            <p className="mt-2 text-xs text-red-700">
              {decodeURIComponent(error)}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-3">
        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-600">
            Henüz proje yok. Yukarıdan <b>+ Yeni Site</b> ile oluşturabilirsin.
          </div>
        ) : (
          projects.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="rounded-2xl border border-zinc-200 bg-white p-4 hover:border-zinc-300"
            >
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-semibold text-zinc-950">
                    {p.name}
                  </div>
                  {p.description && (
                    <div className="text-sm text-zinc-600">{p.description}</div>
                  )}
                </div>
                <div className="text-xs text-zinc-500">
                  Ödeme: {paymentStatusLabelTr(p.payment_status)}
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

