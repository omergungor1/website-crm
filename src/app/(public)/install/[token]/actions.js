'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  getInstallationFormByToken,
  updateInstallationFormByToken,
} from '@/lib/data/installation-forms';
import { uploadInstallationGalleryFiles } from '@/lib/storage-install';
import {
  isValidTurkishLandlineOptional,
  isValidTurkishMobile,
  normalizeLandlineForStore,
  normalizeMobileForStore,
} from '@/lib/phone-tr';
import { validateWorkingSchedule } from '@/lib/working-hours-schedule';

const MAX_GALLERY = 20;
const MAX_FILE_BYTES = 3 * 1024 * 1024;

function parseJson(raw, fallback = null) {
  const v = String(raw || '').trim();
  if (!v) return fallback;
  try {
    return JSON.parse(v);
  } catch {
    return fallback;
  }
}

function phoneErrorRedirect(token, message) {
  redirect(`/install/${token}?error=${encodeURIComponent(message)}`);
}

export async function savePublicInstallFormAction(token, formData) {
  const existing = await getInstallationFormByToken(token);
  if (!existing) {
    redirect(`/install/${token}?error=${encodeURIComponent('Form bulunamadı.')}`);
  }
  if (existing.is_completed) {
    redirect(
      `/install/${token}?error=${encodeURIComponent(
        'Bu form tamamlandı ve kilitlendi; artık düzenlenemez.'
      )}`
    );
  }

  const submitMode = String(formData.get('install_submit_mode') || 'draft').trim();
  const finalize = submitMode === 'finalize';

  const social_links = parseJson(formData.get('social_links_json'), {});
  const color_palette = parseJson(formData.get('color_palette_json'), null);
  const services = parseJson(formData.get('services_json'), []);
  const service_regions = parseJson(formData.get('service_regions_json'), []);
  const menu_items = parseJson(formData.get('menu_items_json'), []);
  const pages = parseJson(formData.get('pages_json'), { popular: {}, custom: [] });
  const requested_domains = parseJson(formData.get('requested_domains_json'), []);

  const gallery_keep = parseJson(formData.get('gallery_keep_json'), []);

  const files = formData.getAll('gallery_files').filter(Boolean);

  if (files.length) {
    for (const f of files) {
      if (f.size > MAX_FILE_BYTES) {
        redirect(
          `/install/${token}?error=${encodeURIComponent('Her görsel en fazla 3MB olabilir.')}`
        );
      }
      if (!String(f.type || '').startsWith('image/')) {
        redirect(
          `/install/${token}?error=${encodeURIComponent('Sadece görsel dosyaları yükleyebilirsiniz.')}`
        );
      }
    }
  }

  const keep = Array.isArray(gallery_keep) ? gallery_keep.filter(Boolean) : [];
  const totalAfter = keep.length + files.length;
  if (totalAfter > MAX_GALLERY) {
    redirect(
      `/install/${token}?error=${encodeURIComponent(`En fazla ${MAX_GALLERY} görsel ekleyebilirsiniz.`)}`
    );
  }

  let newUrls = [];
  if (files.length) {
    newUrls = await uploadInstallationGalleryFiles(token, files);
  }

  const gallery_images = [...keep, ...newUrls];

  const contactPhoneRaw = String(formData.get('contact_phone') || '').trim();
  if (contactPhoneRaw && !isValidTurkishMobile(contactPhoneRaw)) {
    phoneErrorRedirect(
      token,
      'Cep telefonu 05XX XXX XX XX formatında ve 11 hane olmalıdır (05 ile başlamalı).'
    );
  }
  const landlineRaw = String(formData.get('landline_phone') || '').trim();
  if (landlineRaw && !isValidTurkishLandlineOptional(landlineRaw)) {
    phoneErrorRedirect(
      token,
      'Sabit hat 0XXX XXX XX XX formatında ve 11 hane olmalıdır.'
    );
  }

  const authorizedPersonPhoneRaw = String(formData.get('authorized_person_phone') || '').trim();
  if (authorizedPersonPhoneRaw && !isValidTurkishMobile(authorizedPersonPhoneRaw)) {
    phoneErrorRedirect(
      token,
      'Yetkili telefonu 05XX XXX XX XX formatında ve 11 hane olmalıdır (05 ile başlamalı).'
    );
  }

  const workingHoursRaw = String(formData.get('working_hours') || '').trim();
  if (workingHoursRaw) {
    try {
      const scheduleObj = JSON.parse(workingHoursRaw);
      const whErr = validateWorkingSchedule(scheduleObj);
      if (whErr) phoneErrorRedirect(token, whErr);
    } catch {
      phoneErrorRedirect(token, 'Çalışma saatleri verisi geçersiz.');
    }
  }

  const patch = {
    business_name: String(formData.get('business_name') || '').trim() || null,
    contact_name: String(formData.get('contact_name') || '').trim() || null,
    contact_phone: contactPhoneRaw ? normalizeMobileForStore(contactPhoneRaw) : null,
    contact_phone_has_whatsapp: formData.get('contact_phone_has_whatsapp') === 'on',
    landline_phone: landlineRaw ? normalizeLandlineForStore(landlineRaw) : null,
    email: String(formData.get('email') || '').trim() || null,
    address: String(formData.get('address') || '').trim() || null,
    google_maps_link: String(formData.get('google_maps_link') || '').trim() || null,
    working_hours: workingHoursRaw || null,
    sector: String(formData.get('sector') || '').trim() || null,

    requested_domains: Array.isArray(requested_domains) ? requested_domains : [],

    brand_tone: String(formData.get('brand_tone') || '').trim() || null,
    competitor_website: String(formData.get('competitor_website') || '').trim() || null,
    similarity_level: String(formData.get('similarity_level') || '').trim() || null,
    main_goal: String(formData.get('main_goal') || '').trim() || null,

    about_text: String(formData.get('about_text') || '').trim() || null,
    about_generate: formData.get('about_generate') === 'on',
    slogan: String(formData.get('slogan') || '').trim() || null,

    kvkk_required: formData.get('kvkk_required') === 'on',
    privacy_required: formData.get('privacy_required') === 'on',

    authorized_person_phone: authorizedPersonPhoneRaw
      ? normalizeMobileForStore(authorizedPersonPhoneRaw)
      : null,

    social_links: typeof social_links === 'object' && social_links ? social_links : null,
    color_palette: color_palette || null,
    services: Array.isArray(services) ? services : null,
    service_regions: Array.isArray(service_regions) ? service_regions : null,
    menu_items: Array.isArray(menu_items) ? menu_items : null,
    pages: pages && typeof pages === 'object' ? pages : null,
    gallery_images: gallery_images.length ? gallery_images : null,

    is_completed: finalize,
  };

  await updateInstallationFormByToken(token, patch);

  const after = String(formData.get('redirect_after_save') || '').trim();
  const softSave = formData.get('soft_save') === 'on';

  /** CRM’de taslak kayıtta tam sayfa yönlendirmesi yok; scroll korunur. */
  if (
    softSave &&
    !finalize &&
    after.startsWith('/') &&
    !after.startsWith('//') &&
    !after.includes('://')
  ) {
    const pathname = after.split('?')[0];
    revalidatePath(pathname);
    return { ok: true };
  }

  if (after.startsWith('/') && !after.startsWith('//') && !after.includes('://')) {
    const [pathname, query = ''] = after.split('?');
    const sp = new URLSearchParams(query);
    sp.set('saved', '1');
    redirect(`${pathname}?${sp.toString()}`);
  }

  redirect(`/install/${token}?saved=1`);
}
