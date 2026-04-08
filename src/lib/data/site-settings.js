import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isAdminUser } from '@/lib/authz';

async function canAccessProject(user, projectId) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('projects')
    .select('id,user_id')
    .eq('id', projectId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  if (isAdminUser(user)) return true;
  return data.user_id === user.id;
}

export async function getSiteSettings(user, projectId) {
  if (!(await canAccessProject(user, projectId))) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('project_id', projectId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function upsertSiteSettings(user, projectId, patch) {
  if (!(await canAccessProject(user, projectId))) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        project_id: projectId,
        google_analytics_id: patch.google_analytics_id || null,
        google_search_console: patch.google_search_console || null,
      },
      { onConflict: 'project_id' }
    )
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

