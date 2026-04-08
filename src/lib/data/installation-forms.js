import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isAdminUser } from '@/lib/authz';

export async function getInstallationFormForProject(user, projectId) {
  const supabase = await createSupabaseServerClient();

  // Önce project ownership kontrolü
  const { data: project, error: projectError } = await supabase
    .from('projects')
    .select('id,user_id')
    .eq('id', projectId)
    .maybeSingle();

  if (projectError) throw projectError;
  if (!project) return null;
  if (!isAdminUser(user) && project.user_id !== user.id) return null;

  const { data, error } = await supabase
    .from('installation_forms')
    .select('*')
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function getInstallationFormByToken(publicToken) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('installation_forms')
    .select('*, projects(name)')
    .eq('public_token', publicToken)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function ensureInstallationFormForProject(user, projectId, publicToken) {
  const supabase = await createSupabaseServerClient();

  // upsert: project_id unique
  const { data, error } = await supabase
    .from('installation_forms')
    .upsert(
      {
        project_id: projectId,
        public_token: publicToken,
      },
      { onConflict: 'project_id' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateInstallationFormByToken(publicToken, patch) {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from('installation_forms')
    .update(patch)
    .eq('public_token', publicToken)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

