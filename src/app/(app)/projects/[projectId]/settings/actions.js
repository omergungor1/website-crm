'use server';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { upsertSiteSettings } from '@/lib/data/site-settings';

export async function saveSiteSettingsAction(projectId, formData) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const google_analytics_id = String(formData.get('google_analytics_id') || '').trim();
  const google_search_console = String(formData.get('google_search_console') || '').trim();

  await upsertSiteSettings(user, projectId, {
    google_analytics_id,
    google_search_console,
  });

  redirect(`/projects/${projectId}/settings?saved=1`);
}

