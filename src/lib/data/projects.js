import { randomUUID } from 'crypto';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isAdminUser } from '@/lib/authz';
import { ensureInstallationFormForProject } from '@/lib/data/installation-forms';

export async function listProjectsForUser(user) {
  const supabase = await createSupabaseServerClient();

  const base = supabase
    .from('projects')
    .select('id,user_id,name,description,payment_status,created_at,updated_at')
    .order('created_at', { ascending: false });

  const query = isAdminUser(user) ? base : base.eq('user_id', user.id);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createProjectForUser(user, { name, description }) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('projects')
    .insert({
      user_id: user.id,
      name,
      description: description || null,
    })
    .select('id')
    .single();

  if (error) throw error;

  await ensureInstallationFormForProject(user, data.id, randomUUID());

  return data;
}

export async function getProjectByIdForUser(user, projectId) {
  const supabase = await createSupabaseServerClient();

  const base = supabase
    .from('projects')
    .select('id,user_id,name,description,payment_status,created_at,updated_at')
    .eq('id', projectId)
    .maybeSingle();

  const { data, error } = await base;
  if (error) throw error;

  if (!data) return null;
  if (!isAdminUser(user) && data.user_id !== user.id) return null;

  return data;
}

