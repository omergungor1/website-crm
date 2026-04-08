import { createSupabaseServerClient } from '@/lib/supabase/server';

export const UPDATE_REQUESTS_BUCKET =
  process.env.SUPABASE_UPDATE_REQUESTS_BUCKET || 'update-request-images';

export async function uploadUpdateRequestImage({
  projectId,
  updateRequestId,
  file,
}) {
  const supabase = await createSupabaseServerClient();

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  const ext = (file.name || 'image').split('.').pop()?.toLowerCase() || 'bin';
  const safeExt = ext.replace(/[^a-z0-9]+/g, '').slice(0, 8) || 'bin';
  const path = `${projectId}/${updateRequestId}/${Date.now()}-${Math.random()
    .toString(16)
    .slice(2)}.${safeExt}`;

  const { error: uploadError } = await supabase.storage
    .from(UPDATE_REQUESTS_BUCKET)
    .upload(path, bytes, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from(UPDATE_REQUESTS_BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

