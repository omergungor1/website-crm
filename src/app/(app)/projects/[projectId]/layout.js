import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { getProjectByIdForUser } from '@/lib/data/projects';
import { paymentStatusLabelTr } from '@/lib/payment-status';
import { ProjectTabs } from './project-tabs';

export default async function ProjectLayout({ children, params }) {
  const { projectId } = await params;

  const user = await getCurrentUser();
  if (!user) notFound();

  const project = await getProjectByIdForUser(user, projectId);
  if (!project) notFound();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-zinc-950">{project.name}</h1>
            {project.description && (
              <p className="mt-1 text-sm text-zinc-600">{project.description}</p>
            )}
            <div className="mt-2 text-xs text-zinc-500">
              Ödeme: {paymentStatusLabelTr(project.payment_status)}
            </div>
          </div>
          <Link
            href="/dashboard"
            className="self-start rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 hover:bg-zinc-50"
          >
            ← Tüm projeler
          </Link>
        </div>

        <ProjectTabs projectId={projectId} />
      </div>

      {children}
    </div>
  );
}

