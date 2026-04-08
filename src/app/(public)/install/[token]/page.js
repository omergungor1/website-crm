import { notFound } from 'next/navigation';
import { getInstallationFormByToken } from '@/lib/data/installation-forms';
import { InstallPublicForm } from './install-public-form';

export default async function PublicInstallFormPage({ params, searchParams }) {
  const { token } = await params;
  const sp = await searchParams;
  const saved = sp?.saved;
  const error = sp?.error;

  const form = await getInstallationFormByToken(token);
  if (!form) notFound();

  const rawProject = form.projects;
  let projectName = null;
  if (rawProject) {
    if (Array.isArray(rawProject)) {
      projectName = String(rawProject[0]?.name || '').trim() || null;
    } else if (typeof rawProject === 'object' && rawProject.name != null) {
      projectName = String(rawProject.name).trim() || null;
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
              {projectName ? (
                <>
                  <span className="text-zinc-600">{projectName}</span>
                  <span className="mx-1.5 font-normal text-zinc-300" aria-hidden>
                    —
                  </span>
                  <span>Kurulum formu</span>
                </>
              ) : (
                'Kurulum formu'
              )}
            </h1>
            <p className="mt-1 text-sm text-zinc-600">
              {form.is_completed ? (
                <>
                  Bu form <b>gönderildi ve kilitlendi</b>. Bilgiler kayıtlıdır; bu link üzerinden artık
                  değişiklik yapılamaz.
                </>
              ) : (
                <>
                  Bilgileri doldurun. Üstteki <b>Kaydet</b> ile taslak saklanır; işiniz bittiğinde alttan{' '}
                  <b>Kaydet ve gönder</b> ile formu ekibimize iletip düzenlemeyi kapatabilirsiniz.
                </>
              )}
            </p>
          </div>

          {error ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              {decodeURIComponent(error)}
            </div>
          ) : null}

          <InstallPublicForm
            token={token}
            initialForm={form}
            urlSavedFlash={Boolean(saved)}
          />
        </div>
      </div>
    </div>
  );
}
