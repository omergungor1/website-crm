import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { getProjectByIdForUser } from '@/lib/data/projects';
import { listDomains } from '@/lib/data/domains';
import { addDomainAction, deleteDomainAction, setPrimaryDomainAction } from './actions';

function StatusPill({ label }) {
  return (
    <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs text-zinc-700">
      {label}
    </span>
  );
}

export default async function DomainsPage({ params, searchParams }) {
  const { projectId } = await params;
  const sp = await searchParams;

  const user = await getCurrentUser();
  if (!user) notFound();

  const project = await getProjectByIdForUser(user, projectId);
  if (!project) notFound();

  const domains = await listDomains(user, projectId);

  const error = sp?.error;
  const added = sp?.added;
  const deleted = sp?.deleted;
  const primary = sp?.primary;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-zinc-950">Domainler</div>
            <p className="mt-1 text-sm text-zinc-600">
              İlk eklenen domain otomatik ana domain olur. Dilersen ana domain’i değiştirebilirsin.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700">
            Vercel’de NS/DNS yönlendirme gerekir.
          </div>
        </div>

        {(error || added || deleted || primary) && (
          <div className="mt-3 rounded-xl border px-3 py-2 text-sm">
            {error ? (
              <span className="text-red-700">{decodeURIComponent(error)}</span>
            ) : added ? (
              <span className="text-emerald-700">Domain eklendi.</span>
            ) : deleted ? (
              <span className="text-emerald-700">Domain silindi.</span>
            ) : (
              <span className="text-emerald-700">Ana domain güncellendi.</span>
            )}
          </div>
        )}

        <form action={addDomainAction.bind(null, projectId)} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            name="domain"
            placeholder="abc.com"
            className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400 sm:w-72"
          />
          <button className="h-11 rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-zinc-800">
            Domain ekle
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="text-sm font-semibold text-zinc-950">Liste</div>
        <div className="mt-3 grid gap-2">
          {domains.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-600">
              Henüz domain eklenmedi.
            </div>
          ) : (
            domains.map((d) => (
              <div
                key={d.id}
                className="flex flex-col gap-2 rounded-2xl border border-zinc-200 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="text-sm font-semibold text-zinc-900">{d.domain}</div>
                    {d.is_primary ? (
                      <span className="inline-flex items-center rounded-full border border-zinc-900 bg-zinc-900 px-2 py-1 text-xs text-white">
                        Ana domain
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusPill label={`availability: ${d.availability_status}`} />
                    <StatusPill label={`purchase: ${d.purchase_status}`} />
                    <StatusPill label={`vercel: ${d.vercel_status}`} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {!d.is_primary ? (
                    <form action={setPrimaryDomainAction.bind(null, projectId, d.id)}>
                      <button className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 hover:bg-zinc-50">
                        Ana yap
                      </button>
                    </form>
                  ) : null}
                  <form action={deleteDomainAction.bind(null, projectId, d.id)}>
                    <button className="rounded-xl border border-red-200 bg-white px-3 py-2 text-sm text-red-700 hover:bg-red-50">
                      Sil
                    </button>
                  </form>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="text-sm font-semibold text-zinc-950">Vercel NS / DNS Talimatı</div>
        <div className="mt-2 grid gap-2 text-sm text-zinc-700">
          <div>
            <b>NS</b>: Domain sağlayıcınız panelinden nameserver’ları Vercel yönlendirmelerine göre güncelleyin.
          </div>
          <div>
            <b>DNS</b>: Vercel’in verdiği A/CNAME kayıtlarını ekleyin. Ardından “domaini bağla” adımı yapılır.
          </div>
          <div className="text-xs text-zinc-500">
            Not: Bu ekranda şimdilik sadece talimat var; Vercel API entegrasyonu daha sonra eklenecek.
          </div>
        </div>
      </div>
    </div>
  );
}

