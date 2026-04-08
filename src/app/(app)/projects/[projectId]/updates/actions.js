'use server';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import {
  addUpdateRequestImage,
  createUpdateRequest,
  getUpdateRequest,
  getAllowedUpdatePageValuesForProject,
  updatePendingUpdateRequest,
} from '@/lib/data/update-requests';
import { uploadUpdateRequestImage } from '@/lib/storage';

function normalizePages(values, allowedSet) {
  const arr = Array.isArray(values) ? values : values ? [values] : [];
  const cleaned = arr
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .filter((v) => allowedSet.has(v));
  return Array.from(new Set(cleaned));
}

/** Boş file input bazen size=0 File üretir; truthy olduğu için ayrıca süzülür. */
function nonEmptyImageFiles(formData, fieldName) {
  return formData
    .getAll(fieldName)
    .filter((f) => f instanceof Blob && f.size > 0);
}

function assertUploads(files) {
  if (!files || files.length === 0) return;
  if (files.length > 20) throw new Error('En fazla 20 görsel yükleyebilirsiniz.');
  for (const f of files) {
    if (f.size > 3 * 1024 * 1024) {
      throw new Error('Her görsel en fazla 3MB olmalıdır.');
    }
    if (!String(f.type || '').startsWith('image/')) {
      throw new Error('Sadece görsel dosyaları yükleyebilirsiniz.');
    }
  }
}

export async function createUpdateRequestAction(projectId, formData) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const allowed = new Set(await getAllowedUpdatePageValuesForProject(user, projectId));
  const pages = normalizePages(formData.getAll('pages'), allowed);
  const custom_page = String(formData.get('custom_page') || '').trim();
  const description = String(formData.get('description') || '').trim();

  const created = await createUpdateRequest(user, projectId, {
    pages,
    custom_page: custom_page || null,
    description: description || null,
  });

  if (!created?.id) redirect(`/projects/${projectId}/updates?error=Talep%20oluşturulamadı.`);

  const files = nonEmptyImageFiles(formData, 'images');
  assertUploads(files);

  for (const file of files) {
    const url = await uploadUpdateRequestImage({
      projectId,
      updateRequestId: created.id,
      file,
    });
    await addUpdateRequestImage(created.id, url);
  }

  redirect(`/projects/${projectId}/updates?created=1`);
}

export async function updatePendingUpdateRequestAction(projectId, requestId, formData) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const existing = await getUpdateRequest(user, projectId, requestId);
  if (!existing) redirect(`/projects/${projectId}/updates?error=Talep%20bulunamadı.`);
  if (existing.status !== 'pending') {
    redirect(`/projects/${projectId}/updates?error=Sadece%20beklemedeki%20talepler%20güncellenebilir.`);
  }

  const allowed = new Set(await getAllowedUpdatePageValuesForProject(user, projectId));
  const pages = normalizePages(formData.getAll('pages'), allowed);
  const custom_page = String(formData.get('custom_page') || '').trim();
  const description = String(formData.get('description') || '').trim();

  await updatePendingUpdateRequest(user, projectId, requestId, {
    pages,
    custom_page: custom_page || null,
    description: description || null,
  });

  const files = nonEmptyImageFiles(formData, 'images');
  assertUploads(files);

  for (const file of files) {
    const url = await uploadUpdateRequestImage({
      projectId,
      updateRequestId: requestId,
      file,
    });
    await addUpdateRequestImage(requestId, url);
  }

  redirect(`/projects/${projectId}/updates?updated=1`);
}

