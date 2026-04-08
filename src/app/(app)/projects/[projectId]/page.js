import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { getProjectByIdForUser } from '@/lib/data/projects';

export default async function ProjectPage({ params }) {
  const { projectId } = await params;

  const user = await getCurrentUser();
  if (!user) notFound();

  const project = await getProjectByIdForUser(user, projectId);
  if (!project) notFound();

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4">
      <div className="text-sm text-zinc-700">
        Bu sayfa proje detay özetidir. Üstteki menüden domain, kurulum formu,
        güncelleme talepleri ve ayarlara geçebilirsiniz.
      </div>
    </div>
  );
}

