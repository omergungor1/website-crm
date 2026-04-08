import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isAdminUser } from '@/lib/authz';
import { POPULAR_PAGE_LABELS } from '@/lib/install-palettes';
import { getInstallationFormForProject } from '@/lib/data/installation-forms';

/**
 * Güncelleme talebi formundaki sayfa kutucukları: kurulum formu ile aynı popüler liste,
 * projeye özel eklenen sayfalar, en üstte "Tüm sayfalar", sonda "Özel".
 */
export function buildUpdatePageOptionsFromInstallationForm(form) {
  const customs = [];
  const raw = form?.pages;
  if (raw && typeof raw === 'object' && Array.isArray(raw.custom)) {
    raw.custom.forEach((c) => {
      const name = typeof c === 'string' ? c : c?.name || '';
      const t = String(name).trim();
      if (t && !customs.includes(t)) customs.push(t);
    });
  }

  const seen = new Set();
  const ordered = ['Tüm sayfalar', ...POPULAR_PAGE_LABELS, ...customs, 'Özel'];
  return ordered.filter((x) => {
    if (seen.has(x)) return false;
    seen.add(x);
    return true;
  });
}

export async function getAllowedUpdatePageValuesForProject(user, projectId) {
  const form = await getInstallationFormForProject(user, projectId);
  return buildUpdatePageOptionsFromInstallationForm(form);
}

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

export async function listUpdateRequests(user, projectId) {
  if (!(await canAccessProject(user, projectId))) return [];

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('update_requests')
    .select(
      'id,project_id,status,pages,custom_page,description,created_by,created_at,updated_at,update_request_images(id,image_url,created_at)'
    )
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createUpdateRequest(user, projectId, payload) {
  if (!(await canAccessProject(user, projectId))) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('update_requests')
    .insert({
      project_id: projectId,
      status: 'pending',
      pages: payload.pages || [],
      custom_page: payload.custom_page || null,
      description: payload.description || null,
      created_by: user.id,
    })
    .select('id')
    .single();

  if (error) throw error;
  return data;
}

export async function getUpdateRequest(user, projectId, requestId) {
  if (!(await canAccessProject(user, projectId))) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('update_requests')
    .select('*')
    .eq('id', requestId)
    .eq('project_id', projectId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function updatePendingUpdateRequest(user, projectId, requestId, patch) {
  const existing = await getUpdateRequest(user, projectId, requestId);
  if (!existing) return null;
  if (existing.status !== 'pending') return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('update_requests')
    .update({
      pages: patch.pages || existing.pages || [],
      custom_page: patch.custom_page ?? existing.custom_page ?? null,
      description: patch.description ?? existing.description ?? null,
    })
    .eq('id', requestId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function addUpdateRequestImage(requestId, imageUrl) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('update_request_images')
    .insert({ update_request_id: requestId, image_url: imageUrl })
    .select('id')
    .single();

  if (error) throw error;
  return data;
}

