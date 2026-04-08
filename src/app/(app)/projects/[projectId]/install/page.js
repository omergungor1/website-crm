import { randomUUID } from 'crypto';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { getProjectByIdForUser } from '@/lib/data/projects';
import {
  ensureInstallationFormForProject,
  getInstallationFormForProject,
} from '@/lib/data/installation-forms';
import { InstallPublicForm } from '@/app/(public)/install/[token]/install-public-form';
import { InstallShareBar } from './install-share-bar';

export default async function InstallPage({ params }) {
  const { projectId } = await params;

  const user = await getCurrentUser();
  if (!user) notFound();

  const project = await getProjectByIdForUser(user, projectId);
  if (!project) notFound();

  let form = await getInstallationFormForProject(user, projectId);
  if (!form) {
    form = await ensureInstallationFormForProject(user, projectId, randomUUID());
  }

  const publicToken = form.public_token;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="text-sm font-semibold text-zinc-950">Kurulum formu paylaşımı</div>
        <p className="mt-1 text-sm text-zinc-600">
          Aşağıdaki linki müşteriye gönderin; giriş yapmadan doldurup güncelleyebilir. Siz de aynı
          formu bu sayfadan düzenleyebilirsiniz.
        </p>
        <div className="mt-3">
          <InstallShareBar publicToken={publicToken} />
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-6">
        <h2 className="text-sm font-semibold text-zinc-950">Kurulum formu</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Kayıt müşteri linki ile aynı veritabanı kaydına yazılır. Üstteki <b>Kaydet</b> taslak saklar;
          müşteri <b>Kaydet ve gönder</b> ile formu kilitleyene kadar düzenleyebilir.
        </p>
        <InstallPublicForm
          token={publicToken}
          initialForm={form}
          formClassName="mt-4 grid gap-5"
          redirectAfterSave={`/projects/${projectId}/install`}
          softDraftSave
        />
      </div>
    </div>
  );
}
