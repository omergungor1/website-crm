import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { getProjectByIdForUser } from '@/lib/data/projects';
import {
  getAllowedUpdatePageValuesForProject,
  listUpdateRequests,
} from '@/lib/data/update-requests';
import {
  createUpdateRequestAction,
  updatePendingUpdateRequestAction,
} from './actions';
import { UpdatePagesMultiSelect } from './update-pages-select';

function Badge({ status }) {
  const cls =
    status === 'completed'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'in_progress'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-zinc-50 text-zinc-700 border-zinc-200';

  const label =
    status === 'completed' ? 'Tamamlandı' : status === 'in_progress' ? 'Yapılıyor' : 'Beklemede';

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-1 text-xs ${cls}`}>
      {label}
    </span>
  );
}

export default async function UpdatesPage({ params, searchParams }) {
  const { projectId } = await params;
  const sp = await searchParams;

  const user = await getCurrentUser();
  if (!user) notFound();

  const project = await getProjectByIdForUser(user, projectId);
  if (!project) notFound();

  const requests = await listUpdateRequests(user, projectId);
  const pageOptions = await getAllowedUpdatePageValuesForProject(user, projectId);

  const error = sp?.error;
  const created = sp?.created;
  const updated = sp?.updated;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="text-sm font-semibold text-zinc-950">Güncelleme Talepleri</div>
            <p className="mt-1 text-sm text-zinc-600">
              Beklemedeki talepler güncellenebilir. Yapılıyor/Tamamlandı durumunda kilitlenir.
            </p>
          </div>
          <div className="text-xs text-zinc-500">
            Görsel: max 20 adet, dosya başına max 3MB
          </div>
        </div>

        {(error || created || updated) && (
          <div className="mt-3 rounded-xl border px-3 py-2 text-sm">
            {error ? (
              <span className="text-red-700">{decodeURIComponent(error)}</span>
            ) : created ? (
              <span className="text-emerald-700">Talep oluşturuldu.</span>
            ) : (
              <span className="text-emerald-700">Talep güncellendi.</span>
            )}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="text-sm font-semibold text-zinc-950">+ Yeni Güncelleme</div>
        <form action={createUpdateRequestAction.bind(null, projectId)} className="mt-3 grid gap-3">
          <UpdatePagesMultiSelect pageOptions={pageOptions} customInputId="update-custom-page-new" />
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Detaylı açıklama</span>
            <textarea
              name="description"
              rows={4}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
              placeholder="İstediğiniz güncellemeleri detaylı yazın..."
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Görsel yükleme</span>
            <input
              name="images"
              type="file"
              accept="image/*"
              multiple
              className="block w-full text-sm text-zinc-700 file:mr-3 file:rounded-xl file:border-0 file:bg-zinc-900 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-zinc-800"
            />
          </label>
          <button className="h-11 rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-zinc-800">
            Talebi kaydet
          </button>
          <p className="text-xs text-zinc-500">
            Not: Storage için bucket adı varsayılan <span className="font-mono">update-request-images</span>.
            Public URL kullanıyoruz; bucket “public” olmalı.
          </p>
        </form>
      </div>

      <div className="grid gap-3">
        {requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-600">
            Henüz güncelleme talebi yok.
          </div>
        ) : (
          requests.map((r) => (
            <div key={r.id} className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge status={r.status} />
                    <span className="text-xs text-zinc-500">
                      {new Date(r.created_at).toLocaleString('tr-TR')}
                    </span>
                  </div>
                  <div className="text-sm text-zinc-800">
                    <b>Sayfalar:</b>{' '}
                    {Array.isArray(r.pages) && r.pages.length ? r.pages.join(', ') : '-'}
                    {r.custom_page ? ` | Özel: ${r.custom_page}` : ''}
                  </div>
                  {r.description ? (
                    <div className="whitespace-pre-wrap text-sm text-zinc-700">
                      {r.description}
                    </div>
                  ) : null}
                </div>
              </div>

              {Array.isArray(r.update_request_images) && r.update_request_images.length ? (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {r.update_request_images.map((img) => (
                    <a
                      key={img.id}
                      href={img.image_url}
                      target="_blank"
                      rel="noreferrer"
                      className="relative aspect-square overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50"
                    >
                      <Image
                        src={img.image_url}
                        alt="Görsel"
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 50vw, 25vw"
                      />
                    </a>
                  ))}
                </div>
              ) : null}

              {r.status === 'pending' ? (
                <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                  <div className="text-sm font-medium text-zinc-800">Güncelle (beklemede)</div>
                  <form
                    action={updatePendingUpdateRequestAction.bind(null, projectId, r.id)}
                    className="mt-3 grid gap-3"
                  >
                    <UpdatePagesMultiSelect
                      pageOptions={pageOptions}
                      defaultSelected={Array.isArray(r.pages) ? r.pages : []}
                      defaultCustomPage={r.custom_page || ''}
                      customInputId={`update-custom-page-${r.id}`}
                    />
                    <label className="grid gap-1 text-sm">
                      <span className="font-medium text-zinc-700">Açıklama</span>
                      <textarea
                        name="description"
                        defaultValue={r.description || ''}
                        rows={4}
                        className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-400"
                      />
                    </label>
                    <label className="grid gap-1 text-sm">
                      <span className="font-medium text-zinc-700">Yeni görseller ekle</span>
                      <input
                        name="images"
                        type="file"
                        accept="image/*"
                        multiple
                        className="block w-full text-sm text-zinc-700 file:mr-3 file:rounded-xl file:border-0 file:bg-zinc-900 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-zinc-800"
                      />
                    </label>
                    <button className="h-11 rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white hover:bg-zinc-800">
                      Güncelle
                    </button>
                  </form>
                </div>
              ) : (
                <div className="mt-3 text-xs text-zinc-500">
                  Bu talep <b>{r.status}</b> durumunda olduğu için güncellenemez.
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

