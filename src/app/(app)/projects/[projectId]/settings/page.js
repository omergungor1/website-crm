import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { getProjectByIdForUser } from '@/lib/data/projects';
import { getSiteSettings } from '@/lib/data/site-settings';
import { saveSiteSettingsAction } from './actions';

export default async function SettingsPage({ params, searchParams }) {
  const { projectId } = await params;
  const sp = await searchParams;

  const user = await getCurrentUser();
  if (!user) notFound();

  const project = await getProjectByIdForUser(user, projectId);
  if (!project) notFound();

  const settings = await getSiteSettings(user, projectId);
  const saved = sp?.saved;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-zinc-950">Site Ayarları</div>
          <p className="mt-1 text-sm text-zinc-600">
            Google Analytics ve Search Console bilgilerini buradan yönetebilirsiniz.
          </p>
        </div>
        {saved ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Kaydedildi
          </div>
        ) : null}
      </div>

      <form action={saveSiteSettingsAction.bind(null, projectId)} className="mt-5 grid gap-3">
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-zinc-700">Google Analytics ID</span>
          <input
            name="google_analytics_id"
            defaultValue={settings?.google_analytics_id || ''}
            placeholder="Örn: G-XXXXXXXXXX"
            className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
          />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-zinc-700">Search Console</span>
          <input
            name="google_search_console"
            defaultValue={settings?.google_search_console || ''}
            placeholder="Doğrulama kodu / property / not"
            className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
          />
        </label>
        <button className="mt-2 h-11 rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-zinc-800">
          Kaydet
        </button>
      </form>
    </div>
  );
}

