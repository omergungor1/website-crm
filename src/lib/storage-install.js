import { createClient } from '@supabase/supabase-js';

const BUCKET = process.env.SUPABASE_INSTALL_GALLERY_BUCKET || 'installation-gallery';

function getAnonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
  if (!url || !key) {
    throw new Error('Supabase env eksik.');
  }
  return createClient(url, key);
}

/**
 * Kurulum formu galerisi — public form server action içinden anon key ile upload.
 * Supabase Storage’da bucket public + uygun RLS/policy gerekir.
 */
export async function uploadInstallationGalleryFiles(publicToken, files) {
  if (!files?.length) return [];

  const supabase = getAnonClient();
  const urls = [];

  for (const file of files) {
    const safeName = String(file.name || 'image')
      .replace(/[^\w.-]+/g, '_')
      .slice(0, 80);
    const path = `${publicToken}/${Date.now()}-${Math.random().toString(16).slice(2)}-${safeName}`;

    const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
      contentType: file.type || 'image/jpeg',
      upsert: false,
    });

    if (error) throw error;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    urls.push(data.publicUrl);
  }

  return urls;
}
