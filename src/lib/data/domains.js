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

export async function listDomains(user, projectId) {
  if (!(await canAccessProject(user, projectId))) return [];
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('domains')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function createDomain(user, projectId, domain) {
  if (!(await canAccessProject(user, projectId))) return null;
  const supabase = await createSupabaseServerClient();

  const existing = await listDomains(user, projectId);
  const shouldBePrimary = existing.length === 0;

  const { data, error } = await supabase
    .from('domains')
    .insert({
      project_id: projectId,
      domain,
      is_primary: shouldBePrimary,
      availability_status: 'checking',
      purchase_status: 'not_purchased',
      vercel_status: 'pending',
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteDomain(user, projectId, domainId) {
  if (!(await canAccessProject(user, projectId))) return null;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('domains')
    .delete()
    .eq('id', domainId)
    .eq('project_id', projectId);
  if (error) throw error;
  return true;
}

export async function setPrimaryDomain(user, projectId, domainId) {
  if (!(await canAccessProject(user, projectId))) return null;
  const supabase = await createSupabaseServerClient();

  // önce hepsini false
  const { error: clearError } = await supabase
    .from('domains')
    .update({ is_primary: false })
    .eq('project_id', projectId);
  if (clearError) throw clearError;

  const { error: setError } = await supabase
    .from('domains')
    .update({ is_primary: true })
    .eq('id', domainId)
    .eq('project_id', projectId);
  if (setError) throw setError;

  return true;
}

