'use server';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { createProjectForUser } from '@/lib/data/projects';

export async function createProjectAction(formData) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const name = String(formData.get('name') || '').trim();
  const description = String(formData.get('description') || '').trim();

  if (!name) {
    redirect('/dashboard?error=Proje%20adı%20zorunlu.');
  }

  const created = await createProjectForUser(user, { name, description });
  redirect(`/projects/${created.id}`);
}

