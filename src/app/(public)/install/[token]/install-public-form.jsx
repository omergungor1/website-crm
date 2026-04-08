'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { savePublicInstallFormAction } from './actions';
import { COLOR_PRESETS, POPULAR_PAGE_LABELS } from '@/lib/install-palettes';
import {
  formatTurkishLandlineInput,
  formatTurkishMobileInput,
  isValidTurkishLandlineOptional,
  isValidTurkishMobile,
} from '@/lib/phone-tr';
import {
  parseWorkingHoursFromDb,
  validateWorkingSchedule,
  WORKING_DAY_KEYS,
  WORKING_DAY_LABELS,
} from '@/lib/working-hours-schedule';

const MAX_GALLERY = 20;
const MAX_FILE = 3 * 1024 * 1024;

function IconSave({ className }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M17 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7l-4-4zm-5 16a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm2-8H7V5h7v6z" />
    </svg>
  );
}

function IconCheckCircle({ className }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
      />
    </svg>
  );
}

function emptySocial() {
  return {
    instagram: '',
    twitter: '',
    facebook: '',
    linkedin: '',
    youtube: '',
    tiktok: '',
    other: '',
  };
}

function initSocial(form) {
  const s = form?.social_links;
  if (!s || typeof s !== 'object') return emptySocial();
  return { ...emptySocial(), ...s };
}

function initColor(form) {
  const cp = form?.color_palette;
  if (cp?.source === 'manual') {
    return {
      manualMode: true,
      presetId: cp.presetId || '',
      manual: {
        primary: cp.primary || '#000000',
        secondary: cp.secondary || '#666666',
        accent: cp.accent || '#3b82f6',
      },
    };
  }
  if (cp?.source === 'preset' && cp?.presetId) {
    return {
      manualMode: false,
      presetId: cp.presetId,
      manual: { primary: '#000000', secondary: '#666666', accent: '#3b82f6' },
    };
  }
  return {
    manualMode: false,
    presetId: COLOR_PRESETS[0]?.id || '',
    manual: { primary: '#000000', secondary: '#666666', accent: '#3b82f6' },
  };
}

function initPopularPages(form) {
  const base = {};
  POPULAR_PAGE_LABELS.forEach((p) => {
    base[p] = p === 'Ana Sayfa';
  });
  const raw = form?.pages;
  let merged = { ...base };

  if (raw && typeof raw === 'object' && raw.popular && typeof raw.popular === 'object') {
    merged = { ...merged, ...raw.popular };
    if (raw.popular.KVKK === undefined) {
      merged.KVKK = Boolean(form?.kvkk_required);
    }
    if (raw.popular['Gizlilik sözleşmesi'] === undefined) {
      merged['Gizlilik sözleşmesi'] = Boolean(form?.privacy_required);
    }
    if (raw.popular['S.S.S.'] !== undefined) {
      const key = 'S.S.S. (sık sorulan sorular)';
      merged[key] = Boolean(raw.popular['S.S.S.'] || merged[key]);
    }
    delete merged['S.S.S.'];
  } else if (Array.isArray(raw)) {
    raw.forEach((name) => {
      if (name === 'S.S.S.') {
        merged['S.S.S. (sık sorulan sorular)'] = true;
      } else if (POPULAR_PAGE_LABELS.includes(name)) {
        merged[name] = true;
      }
    });
    merged.KVKK = Boolean(form?.kvkk_required);
    merged['Gizlilik sözleşmesi'] = Boolean(form?.privacy_required);
  } else {
    merged.KVKK = Boolean(form?.kvkk_required);
    merged['Gizlilik sözleşmesi'] = Boolean(form?.privacy_required);
  }

  return merged;
}

function initCustomPages(form) {
  const raw = form?.pages;
  if (raw && typeof raw === 'object' && Array.isArray(raw.custom)) {
    return raw.custom.map((c) => ({
      name: typeof c === 'string' ? c : c?.name || '',
      wanted: typeof c === 'object' && c ? Boolean(c.wanted) : true,
    }));
  }
  return [];
}

function initServices(form) {
  const s = form?.services;
  if (Array.isArray(s) && s.length) {
    return s
      .map((row) => ({
        name: row?.name || '',
        description: row?.description || '',
      }))
      .filter((row) => row.name.trim() || row.description.trim());
  }
  return [];
}

function initRegions(form) {
  const r = form?.service_regions;
  if (Array.isArray(r)) return r.map(String).filter(Boolean);
  if (typeof r === 'string' && r.trim()) return [r.trim()];
  return [];
}

function initMenu(form) {
  const m = form?.menu_items;
  if (Array.isArray(m) && m.length) {
    return m
      .map((row) => ({
        title: row?.title || row?.name || '',
        detail: row?.detail || row?.price || '',
      }))
      .filter((row) => row.title.trim() || row.detail.trim());
  }
  return [];
}

function initDomains(form) {
  if (Array.isArray(form?.requested_domains) && form.requested_domains.length) {
    return form.requested_domains.map(String).filter(Boolean);
  }
  if (form?.requested_domain && String(form.requested_domain).trim()) {
    return [String(form.requested_domain).trim()];
  }
  return [];
}

export function InstallPublicForm({
  token,
  initialForm,
  formClassName = 'mt-6 grid gap-5',
  /** CRM gibi gömülü kullanımda kayıt sonrası bu sayfaya dön */
  redirectAfterSave,
  /** CRM: taslak Kaydet’te yönlendirme yok, satır içi onay + scroll korunur */
  softDraftSave = false,
  /** Public: ?saved=1 ile gelince Kaydet şeridinde bildirim (scroll’da görünür) */
  urlSavedFlash = false,
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [draftSavedToast, setDraftSavedToast] = useState(false);
  const [publicSavedToast, setPublicSavedToast] = useState(() => Boolean(urlSavedFlash));
  const draftSavedTimerRef = useRef(null);
  const fileInputRef = useRef(null);
  const formRef = useRef(null);
  const submitModeRef = useRef('draft');
  const isLocked = Boolean(initialForm?.is_completed);

  useEffect(() => {
    return () => {
      if (draftSavedTimerRef.current) clearTimeout(draftSavedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!urlSavedFlash) {
      setPublicSavedToast(false);
      return;
    }
    setPublicSavedToast(true);
    const id = setTimeout(() => {
      setPublicSavedToast(false);
      router.replace(`/install/${token}`, { scroll: false });
    }, 5000);
    return () => clearTimeout(id);
  }, [urlSavedFlash, token, router]);

  useEffect(() => {
    if (!finalizeOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setFinalizeOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finalizeOpen]);

  const [social, setSocial] = useState(() => initSocial(initialForm));
  const [colorState, setColorState] = useState(() => initColor(initialForm));
  const [services, setServices] = useState(() => initServices(initialForm));
  const [regions, setRegions] = useState(() => initRegions(initialForm));
  const [regionInput, setRegionInput] = useState('');
  const [serviceNameInput, setServiceNameInput] = useState('');
  const [serviceDescInput, setServiceDescInput] = useState('');
  const [menuTitleInput, setMenuTitleInput] = useState('');
  const [menuDetailInput, setMenuDetailInput] = useState('');
  const [menuItems, setMenuItems] = useState(() => initMenu(initialForm));
  const [domains, setDomains] = useState(() => initDomains(initialForm));
  const [domainInput, setDomainInput] = useState('');
  const [popularPages, setPopularPages] = useState(() => initPopularPages(initialForm));
  const [customPages, setCustomPages] = useState(() => initCustomPages(initialForm));
  const [customPageInput, setCustomPageInput] = useState('');

  const [existingGallery, setExistingGallery] = useState(() =>
    Array.isArray(initialForm?.gallery_images) ? [...initialForm.gallery_images] : []
  );
  const existingGalleryRef = useRef(existingGallery);
  useEffect(() => {
    existingGalleryRef.current = existingGallery;
  }, [existingGallery]);

  const [newFiles, setNewFiles] = useState([]);

  const [mobilePhone, setMobilePhone] = useState(() =>
    formatTurkishMobileInput(initialForm?.contact_phone || '')
  );
  const [landlinePhone, setLandlinePhone] = useState(() =>
    formatTurkishLandlineInput(initialForm?.landline_phone || '')
  );
  const [authorizedPersonPhone, setAuthorizedPersonPhone] = useState(() =>
    formatTurkishMobileInput(initialForm?.authorized_person_phone || '')
  );

  const [workingSchedule, setWorkingSchedule] = useState(() =>
    parseWorkingHoursFromDb(initialForm?.working_hours)
  );

  const totalGallery = existingGallery.length + newFiles.length;

  const colorPaletteJson = useMemo(() => {
    if (colorState.manualMode) {
      return {
        source: 'manual',
        primary: colorState.manual.primary,
        secondary: colorState.manual.secondary,
        accent: colorState.manual.accent,
      };
    }
    return {
      source: 'preset',
      presetId: colorState.presetId,
    };
  }, [colorState]);

  const pagesJson = useMemo(
    () => ({ popular: popularPages, custom: customPages }),
    [popularPages, customPages]
  );

  const addFiles = useCallback(
    (fileList) => {
      setNewFiles((prev) => {
        const next = [...prev];
        const egLen = existingGalleryRef.current.length;
        for (const f of fileList) {
          if (!f.type.startsWith('image/')) continue;
          if (f.size > MAX_FILE) continue;
          if (egLen + next.length >= MAX_GALLERY) break;
          next.push(f);
        }
        return next;
      });
    },
    []
  );

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      addFiles(e.dataTransfer.files);
    },
    [addFiles]
  );

  const onFileChange = useCallback(
    (e) => {
      addFiles(e.target.files || []);
      e.target.value = '';
    },
    [addFiles]
  );

  const removeNewFile = useCallback((idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const removeExisting = useCallback((url) => {
    setExistingGallery((prev) => prev.filter((u) => u !== url));
  }, []);

  const normalizeDomain = (raw) => {
    let d = String(raw || '')
      .trim()
      .toLowerCase();
    d = d.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    return d;
  };

  const addDomain = useCallback(() => {
    const d = normalizeDomain(domainInput);
    if (!d) return;
    if (/[ğüşöçıİĞÜŞÖÇ]/.test(d)) return;
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) return;
    if (domains.includes(d)) {
      setDomainInput('');
      return;
    }
    setDomains((prev) => [...prev, d]);
    setDomainInput('');
  }, [domainInput, domains]);

  const removeDomain = useCallback((d) => {
    setDomains((prev) => prev.filter((x) => x !== d));
  }, []);

  const addServiceFromInputs = useCallback(() => {
    const name = serviceNameInput.trim();
    const description = serviceDescInput.trim();
    if (!name) return;
    setServices((prev) => [...prev, { name, description }]);
    setServiceNameInput('');
    setServiceDescInput('');
  }, [serviceNameInput, serviceDescInput]);

  const removeService = useCallback((idx) => {
    setServices((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const addRegion = useCallback(() => {
    const v = regionInput.trim();
    if (!v) return;
    if (regions.includes(v)) {
      setRegionInput('');
      return;
    }
    setRegions((prev) => [...prev, v]);
    setRegionInput('');
  }, [regionInput, regions]);

  const removeRegion = useCallback((r) => {
    setRegions((prev) => prev.filter((x) => x !== r));
  }, []);

  const addMenuFromInputs = useCallback(() => {
    const title = menuTitleInput.trim();
    const detail = menuDetailInput.trim();
    if (!title) return;
    setMenuItems((prev) => [...prev, { title, detail }]);
    setMenuTitleInput('');
    setMenuDetailInput('');
  }, [menuTitleInput, menuDetailInput]);

  const removeMenu = useCallback((idx) => {
    setMenuItems((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const addCustomPage = useCallback(() => {
    const name = customPageInput.trim();
    if (!name) return;
    setCustomPages((prev) => [...prev, { name, wanted: true }]);
    setCustomPageInput('');
  }, [customPageInput]);

  const toggleCustomWanted = useCallback((idx) => {
    setCustomPages((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], wanted: !copy[idx].wanted };
      return copy;
    });
  }, []);

  const removeCustomPage = useCallback((idx) => {
    setCustomPages((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const onSubmit = (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);

    const mob = mobilePhone.trim();
    if (mob && !isValidTurkishMobile(mob)) {
      window.alert(
        'Cep telefonu 05XX XXX XX XX formatında olmalıdır (11 hane, 05 ile başlar).'
      );
      return;
    }
    const land = landlinePhone.trim();
    if (land && !isValidTurkishLandlineOptional(land)) {
      window.alert(
        'Sabit hat 0XXX XXX XX XX formatında ve 11 hane olmalıdır (veya boş bırakın).'
      );
      return;
    }
    const authPhone = authorizedPersonPhone.trim();
    if (authPhone && !isValidTurkishMobile(authPhone)) {
      window.alert(
        'Yetkili telefonu 05XX XXX XX XX formatında olmalıdır (11 hane, 05 ile başlar).'
      );
      return;
    }
    const whErr = validateWorkingSchedule(workingSchedule);
    if (whErr) {
      window.alert(whErr);
      return;
    }
    fd.set('contact_phone', mob);
    fd.set('landline_phone', land);
    fd.set('authorized_person_phone', authPhone);
    fd.set('working_hours', JSON.stringify(workingSchedule));

    if (popularPages.KVKK) fd.set('kvkk_required', 'on');
    else fd.delete('kvkk_required');
    if (popularPages['Gizlilik sözleşmesi']) fd.set('privacy_required', 'on');
    else fd.delete('privacy_required');

    fd.append('social_links_json', JSON.stringify(social));
    fd.append('color_palette_json', JSON.stringify(colorPaletteJson));
    fd.append(
      'services_json',
      JSON.stringify(
        services
          .map((s) => ({
            name: s.name.trim(),
            description: s.description.trim(),
          }))
          .filter((s) => s.name || s.description)
      )
    );
    fd.append('service_regions_json', JSON.stringify(regions));
    fd.append(
      'menu_items_json',
      JSON.stringify(
        menuItems
          .map((m) => ({
            title: m.title.trim(),
            detail: m.detail.trim(),
          }))
          .filter((m) => m.title || m.detail)
      )
    );
    fd.append('pages_json', JSON.stringify(pagesJson));
    fd.append('requested_domains_json', JSON.stringify(domains));
    fd.append('gallery_keep_json', JSON.stringify(existingGallery));

    newFiles.forEach((f) => fd.append('gallery_files', f));

    fd.set('install_submit_mode', submitModeRef.current);

    if (softDraftSave && submitModeRef.current === 'draft') {
      fd.set('soft_save', 'on');
    }

    startTransition(() => {
      void (async () => {
        try {
          const result = await savePublicInstallFormAction(token, fd);
          if (result?.ok && softDraftSave && submitModeRef.current === 'draft') {
            if (draftSavedTimerRef.current) clearTimeout(draftSavedTimerRef.current);
            setDraftSavedToast(true);
            draftSavedTimerRef.current = setTimeout(() => {
              setDraftSavedToast(false);
              draftSavedTimerRef.current = null;
            }, 5000);
            router.refresh();
          }
        } catch {
          /* redirect() — normal akış */
        }
      })();
    });
  };

  const requestSaveDraft = () => {
    submitModeRef.current = 'draft';
    formRef.current?.requestSubmit();
  };

  const confirmFinalizeAndSubmit = () => {
    setFinalizeOpen(false);
    submitModeRef.current = 'finalize';
    formRef.current?.requestSubmit();
  };

  return (
    <form ref={formRef} onSubmit={onSubmit} className={formClassName}>
      {redirectAfterSave ? (
        <input type="hidden" name="redirect_after_save" value={redirectAfterSave} />
      ) : null}

      {!isLocked ? (
        <>
          <p className="mb-2 text-xs leading-relaxed text-zinc-600 sm:max-w-xl">
            <b>Taslak kaydet:</b> İlerlemeniz kaybolmasın diye sık sık kaydedin. Formu ekibe iletmek ve
            düzenlemeyi kapatmak için sayfanın altındaki <b>Kaydet ve gönder</b> adımını kullanın.
          </p>
          <div className="sticky top-0 z-40 -mx-4 mb-3 flex min-h-[2.75rem] items-center justify-end gap-3 border-b border-zinc-200 bg-white/95 px-4 py-1.5 backdrop-blur-sm sm:-mx-6 sm:px-6">
            <div
              className="flex min-w-0 flex-1 justify-end pr-1"
              aria-live="polite"
            >
              {(softDraftSave && draftSavedToast) || publicSavedToast ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                  <IconCheckCircle className="h-5 w-5 shrink-0 text-emerald-600" />
                  Kaydedildi
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={requestSaveDraft}
              disabled={isPending}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white shadow-sm hover:bg-zinc-800 disabled:opacity-60"
            >
              <IconSave className="h-5 w-5" />
              Kaydet
            </button>
          </div>
        </>
      ) : null}

      {isLocked ? (
        <div
          className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          role="status"
        >
          <b>Form gönderildi.</b> Bu kurulum formu kilitlendi; bilgiler kayıtlıdır ve bu sayfadan artık
          değişiklik yapılamaz.
        </div>
      ) : null}

      <fieldset disabled={isLocked} className="contents">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">İşletme adı</span>
            <input
              name="business_name"
              defaultValue={initialForm.business_name || ''}
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Sektör</span>
            <input
              name="sector"
              defaultValue={initialForm.sector || ''}
              placeholder="Örn: Çilingir"
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
            />
          </label>
          <div className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Yetkili telefonu (Size ulaşmak için)</span>
            <span className="text-xs font-normal text-zinc-500">
              Format: 05XX XXX XX XX (11 rakam, cep)
            </span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={authorizedPersonPhone}
              onChange={(e) =>
                setAuthorizedPersonPhone(formatTurkishMobileInput(e.target.value))
              }
              placeholder="05XX XXX XX XX"
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Yetkili adı</span>
            <input
              name="contact_name"
              defaultValue={
                initialForm.contact_name || initialForm.authorized_person_name || ''
              }
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Aktif mail adresi</span>
            <input
              name="email"
              type="email"
              defaultValue={initialForm.email || ''}
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
          </label>
          <div className="grid gap-1 text-sm sm:col-span-2">
            <span className="font-medium text-zinc-700">Cep telefonu</span>
            <span className="text-xs font-normal text-zinc-500">
              Format: 05XX XXX XX XX (11 rakam)
            </span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={mobilePhone}
              onChange={(e) => setMobilePhone(formatTurkishMobileInput(e.target.value))}
              placeholder="05XX XXX XX XX"
              className="h-11 w-full max-w-md rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
              <input
                name="contact_phone_has_whatsapp"
                type="checkbox"
                defaultChecked={Boolean(initialForm.contact_phone_has_whatsapp)}
                className="h-4 w-4"
              />
              <span>WhatsApp kullanıyor musunuz?</span>
            </label>
          </div>
          <label className="grid gap-1 text-sm sm:col-span-2">
            <span className="font-medium text-zinc-700">
              Sabit telefon <span className="font-normal text-zinc-500">(opsiyonel)</span>
            </span>
            <span className="text-xs font-normal text-zinc-500">
              Format: 0XXX XXX XX XX
            </span>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={landlinePhone}
              onChange={(e) => setLandlinePhone(formatTurkishLandlineInput(e.target.value))}
              placeholder="0212 XXX XX XX"
              className="h-11 w-full max-w-md rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Adres</span>
            <input
              name="address"
              defaultValue={initialForm.address || ''}
              placeholder="Açık adres"
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Google Haritalar / İşletme profili linki</span>
            <span className="text-xs font-normal text-zinc-500">
              Harita paylaşımı (goo.gl) veya İşletme profili (g.page) adresi
            </span>
            <input
              name="google_maps_link"
              defaultValue={
                initialForm.google_maps_link || initialForm.google_business_link || ''
              }
              placeholder="https://maps.app.goo.gl/... veya https://g.page/..."
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
          </label>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold text-zinc-950">Çalışma saatleri</div>
          <p className="mt-1 text-xs text-zinc-600">
            Her gün için &quot;24 saat açık&quot; seçebilir veya açılış / kapanış saatini
            girersiniz.
          </p>
          <div className="mt-4 grid gap-3">
            {WORKING_DAY_KEYS.map((dayKey) => {
              const row = workingSchedule[dayKey];
              return (
                <div
                  key={dayKey}
                  className="flex flex-col gap-3 rounded-xl border border-zinc-100 bg-zinc-50 p-3 sm:flex-row sm:flex-wrap sm:items-center"
                >
                  <span className="min-w-[7rem] text-sm font-medium text-zinc-900">
                    {WORKING_DAY_LABELS[dayKey]}
                  </span>
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
                    <input
                      type="checkbox"
                      checked={row.is24h}
                      onChange={(e) => {
                        const v = e.target.checked;
                        setWorkingSchedule((prev) => ({
                          ...prev,
                          [dayKey]: v
                            ? { is24h: true, open: '', close: '' }
                            : { is24h: false, open: prev[dayKey].open, close: prev[dayKey].close },
                        }));
                      }}
                      className="h-4 w-4"
                    />
                    <span>24 saat açık</span>
                  </label>
                  {!row.is24h && (
                    <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
                      <label className="flex items-center gap-2 text-sm text-zinc-700">
                        <span className="text-zinc-600">Açılış</span>
                        <input
                          type="time"
                          value={row.open}
                          onChange={(e) =>
                            setWorkingSchedule((prev) => ({
                              ...prev,
                              [dayKey]: { ...prev[dayKey], open: e.target.value },
                            }))
                          }
                          className="h-10 rounded-lg border border-zinc-200 bg-white px-2 text-sm text-zinc-950 outline-none focus:border-zinc-400"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-sm text-zinc-700">
                        <span className="text-zinc-600">Kapanış</span>
                        <input
                          type="time"
                          value={row.close}
                          onChange={(e) =>
                            setWorkingSchedule((prev) => ({
                              ...prev,
                              [dayKey]: { ...prev[dayKey], close: e.target.value },
                            }))
                          }
                          className="h-10 rounded-lg border border-zinc-200 bg-white px-2 text-sm text-zinc-950 outline-none focus:border-zinc-400"
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Domain adayları */}
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
          <div className="text-sm font-semibold text-zinc-950">İstediğiniz domainler</div>
          <p className="mt-1 text-xs text-zinc-600">
            Birden fazla aday ekleyebilirsiniz. TR karakter içermeyen alan adları yazın.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="ornek.com"
              className="h-11 flex-1 p-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addDomain();
                }
              }}
            />
            <button
              type="button"
              onClick={addDomain}
              disabled={!normalizeDomain(domainInput)}
              className="h-11 shrink-0 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Domain ekle
            </button>
          </div>
          {domains.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {domains.map((d) => (
                <li
                  key={d}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-sm text-zinc-800"
                >
                  <span className="font-mono">{d}</span>
                  <button
                    type="button"
                    aria-label="Kaldır"
                    onClick={() => removeDomain(d)}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-zinc-500 transition hover:bg-red-50 hover:text-red-600"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm sm:col-span-2 sm:max-w-md">
            <span className="font-medium text-zinc-700">Marka dili</span>
            <select
              name="brand_tone"
              defaultValue={initialForm.brand_tone || ''}
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            >
              <option value="">Seçiniz</option>
              <option value="formal">Resmi</option>
              <option value="friendly">Samimi</option>
              <option value="young">Genç</option>
              <option value="premium">Premium</option>
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Rakip örnek site</span>
            <input
              name="competitor_website"
              defaultValue={initialForm.competitor_website || ''}
              placeholder="https://..."
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Ne kadar benzetelim?</span>
            <select
              name="similarity_level"
              defaultValue={initialForm.similarity_level || ''}
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            >
              <option value="">Seçiniz</option>
              <option value="low">Az</option>
              <option value="medium">Orta</option>
              <option value="high">Çok</option>
            </select>
          </label>
        </div>

        <label className="grid gap-1 text-sm">
          <span className="font-medium text-zinc-700">Ana hedef</span>
          <select
            name="main_goal"
            defaultValue={initialForm.main_goal || ''}
            className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
          >
            <option value="">Seçiniz</option>
            <option value="search">Arama</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="reservation">Rezervasyon</option>
            <option value="order">Sipariş</option>
          </select>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium text-zinc-700">Slogan / kısa açıklama</span>
            <textarea
              name="slogan"
              defaultValue={initialForm.slogan || ''}
              rows={3}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-400"
            />
          </label>
          <div className="grid gap-2">
            <label className="flex items-center gap-2 text-sm text-zinc-700">
              <input
                name="about_generate"
                type="checkbox"
                defaultChecked={Boolean(initialForm.about_generate)}
                className="h-4 w-4"
              />
              <span>“Hakkımızda” metnini AI yazsın</span>
            </label>
            <label className="grid gap-1 text-sm">
              <span className="font-medium text-zinc-700">Hakkımızda metni</span>
              <textarea
                name="about_text"
                defaultValue={initialForm.about_text || ''}
                rows={3}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              />
            </label>
          </div>
        </div>

        {/* Sosyal */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold text-zinc-950">Sosyal hesap linkleri</div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              ['instagram', 'Instagram'],
              ['twitter', 'X (Twitter)'],
              ['facebook', 'Facebook'],
              ['linkedin', 'LinkedIn'],
              ['youtube', 'YouTube'],
              ['tiktok', 'TikTok'],
            ].map(([key, label]) => (
              <label key={key} className="grid gap-1 text-sm">
                <span className="font-medium text-zinc-700">{label}</span>
                <input
                  value={social[key] || ''}
                  onChange={(e) =>
                    setSocial((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  placeholder="https://"
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
                />
              </label>
            ))}
            <label className="grid gap-1 text-sm sm:col-span-2">
              <span className="font-medium text-zinc-700">Diğer</span>
              <input
                value={social.other || ''}
                onChange={(e) =>
                  setSocial((prev) => ({ ...prev, other: e.target.value }))
                }
                placeholder="Diğer link"
                className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              />
            </label>
          </div>
        </div>

        {/* Renk paleti */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold text-zinc-950">Renk paleti</div>
          <p className="mt-1 text-xs text-zinc-600">
            Hazır bir palet seçin veya kendiniz renk girin.
          </p>
          <label className="mt-3 flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={colorState.manualMode}
              onChange={(e) =>
                setColorState((prev) => ({ ...prev, manualMode: e.target.checked }))
              }
              className="h-4 w-4"
            />
            <span>Kendim elle gireceğim</span>
          </label>

          {!colorState.manualMode ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    setColorState((prev) => ({ ...prev, presetId: p.id }))
                  }
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${colorState.presetId === p.id
                    ? 'border-zinc-900 ring-2 ring-zinc-900'
                    : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                >
                  <div className="flex gap-1">
                    <span
                      className="h-8 w-8 rounded-lg border border-zinc-200"
                      style={{ background: p.primary }}
                    />
                    <span
                      className="h-8 w-8 rounded-lg border border-zinc-200"
                      style={{ background: p.secondary }}
                    />
                    <span
                      className="h-8 w-8 rounded-lg border border-zinc-200"
                      style={{ background: p.accent }}
                    />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-zinc-900">{p.name}</div>
                    <div className="text-xs text-zinc-500">{p.id}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['primary', 'Ana renk'],
                ['secondary', 'İkincil renk'],
                ['accent', 'Vurgu rengi'],
              ].map(([k, label]) => (
                <div
                  key={k}
                  className="flex min-w-0 flex-col gap-2 rounded-xl border border-zinc-100 bg-zinc-50 p-3"
                >
                  <span className="text-sm font-medium text-zinc-800">{label}</span>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                    <input
                      type="color"
                      value={colorState.manual[k]}
                      onChange={(e) =>
                        setColorState((prev) => ({
                          ...prev,
                          manual: { ...prev.manual, [k]: e.target.value },
                        }))
                      }
                      className="h-10 w-full max-w-[3.75rem] shrink-0 cursor-pointer rounded-md border border-zinc-200 bg-white p-0.5 sm:h-11"
                      title={label}
                    />
                    <input
                      type="text"
                      value={colorState.manual[k]}
                      onChange={(e) =>
                        setColorState((prev) => ({
                          ...prev,
                          manual: { ...prev.manual, [k]: e.target.value },
                        }))
                      }
                      placeholder="#000000"
                      spellCheck={false}
                      className="min-w-0 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 font-mono text-sm text-zinc-950 outline-none focus:border-zinc-400 sm:min-h-[2.75rem]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Hizmetler */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold text-zinc-950">Hizmetler</div>
          <p className="mt-1 text-xs text-zinc-600">
            Hizmet adı ve isteğe bağlı açıklama yazıp <b>Ekle</b> ile listeye ekleyin.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
            <input
              value={serviceNameInput}
              onChange={(e) => setServiceNameInput(e.target.value)}
              placeholder="Hizmet adı"
              className="h-11 flex-1 p-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addServiceFromInputs();
                }
              }}
            />
            <input
              value={serviceDescInput}
              onChange={(e) => setServiceDescInput(e.target.value)}
              placeholder="Kısa açıklama (opsiyonel)"
              className="h-11 flex-1 p-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addServiceFromInputs();
                }
              }}
            />
            <button
              type="button"
              onClick={addServiceFromInputs}
              disabled={!serviceNameInput.trim()}
              className="h-11 shrink-0 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Ekle
            </button>
          </div>
          {services.length > 0 && (
            <ul className="mt-3 grid gap-2">
              {services.map((s, idx) => (
                <li
                  key={`${s.name}-${idx}`}
                  className="flex items-start justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-900">{s.name}</div>
                    {s.description ? (
                      <div className="text-sm text-zinc-600">{s.description}</div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label="Kaldır"
                    onClick={() => removeService(idx)}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-zinc-500 transition hover:bg-red-50 hover:text-red-600"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Hizmet bölgeleri */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold text-zinc-950">Hizmet bölgeleri</div>
          <p className="mt-1 text-xs text-zinc-600">
            Bölge adını yazıp &quot;Bölge ekle&quot; ile ekleyin; istemediğinizi kaldırın.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={regionInput}
              onChange={(e) => setRegionInput(e.target.value)}
              placeholder="Örn: Kadıköy / Anadolu yakası"
              className="h-11 flex-1 p-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addRegion();
                }
              }}
            />
            <button
              type="button"
              onClick={addRegion}
              disabled={!regionInput.trim()}
              className="h-11 shrink-0 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Ekle
            </button>
          </div>
          {regions.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {regions.map((r) => (
                <li
                  key={r}
                  className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-sm text-zinc-800"
                >
                  {r}
                  <button
                    type="button"
                    aria-label="Kaldır"
                    onClick={() => removeRegion(r)}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-zinc-500 transition hover:bg-red-50 hover:text-red-600"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Menü / ürün */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold text-zinc-950">Menü ve ürünler</div>
          <p className="mt-1 text-xs text-zinc-600">
            Ürün veya menü kalemi adı ile isteğe bağlı fiyat/açıklama girin; <b>Ekle</b> ile
            listeye ekleyin.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
            <input
              value={menuTitleInput}
              onChange={(e) => setMenuTitleInput(e.target.value)}
              placeholder="Başlık / ürün adı"
              className="h-11 flex-1 p-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMenuFromInputs();
                }
              }}
            />
            <input
              value={menuDetailInput}
              onChange={(e) => setMenuDetailInput(e.target.value)}
              placeholder="Fiyat / açıklama (opsiyonel)"
              className="h-11 flex-1 p-2 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMenuFromInputs();
                }
              }}
            />
            <button
              type="button"
              onClick={addMenuFromInputs}
              disabled={!menuTitleInput.trim()}
              className="h-11 shrink-0 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Ekle
            </button>
          </div>
          {menuItems.length > 0 && (
            <ul className="mt-3 grid gap-2">
              {menuItems.map((m, idx) => (
                <li
                  key={`${m.title}-${idx}`}
                  className="flex items-start justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-900">{m.title}</div>
                    {m.detail ? (
                      <div className="text-sm text-zinc-600">{m.detail}</div>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label="Kaldır"
                    onClick={() => removeMenu(idx)}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-zinc-500 transition hover:bg-red-50 hover:text-red-600"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Sayfalar */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold text-zinc-950">Sitede hangi sayfalar olsun?</div>
          <p className="mt-1 text-xs text-zinc-600">
            İşaretlediğiniz sayfaları <b>istiyorum</b> olarak kaydederiz. Ana Sayfa varsayılan
            açıktır; KVKK ve gizlilik sözleşmesi sayfalarını da buradan seçebilirsiniz. İsterseniz
            özel sayfa ekleyin.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {POPULAR_PAGE_LABELS.map((label) => (
              <label
                key={label}
                className="flex items-center gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm text-zinc-800"
              >
                <input
                  type="checkbox"
                  checked={Boolean(popularPages[label])}
                  onChange={(e) =>
                    setPopularPages((prev) => ({ ...prev, [label]: e.target.checked }))
                  }
                  className="h-4 w-4"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
          <div className="mt-4 border-t border-zinc-100 pt-4">
            <div className="text-sm font-medium text-zinc-800">Özel sayfa ekle</div>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                value={customPageInput}
                onChange={(e) => setCustomPageInput(e.target.value)}
                placeholder="Örn: Sertifika belgeleri"
                className="h-11 p-2 flex-1 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 outline-none focus:border-zinc-400"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomPage();
                  }
                }}
              />
              <button
                type="button"
                onClick={addCustomPage}
                className="h-11 shrink-0 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Sayfa ekle
              </button>
            </div>
            {customPages.length > 0 && (
              <ul className="mt-3 grid gap-2">
                {customPages.map((c, idx) => (
                  <li
                    key={`${c.name}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2"
                  >
                    <span className="text-sm font-medium text-zinc-900">{c.name}</span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-sm text-zinc-700">
                        <input
                          type="checkbox"
                          checked={c.wanted}
                          onChange={() => toggleCustomWanted(idx)}
                          className="h-4 w-4"
                        />
                        İstiyorum
                      </label>
                      <button
                        type="button"
                        aria-label="Kaldır"
                        onClick={() => removeCustomPage(idx)}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-zinc-500 transition hover:bg-red-50 hover:text-red-600"
                      >
                        ×
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Galeri */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <div className="text-sm font-semibold text-zinc-950">Site için görseller</div>
          <p className="mt-1 text-xs text-zinc-600">
            Sürükleyip bırakın veya tıklayın. En fazla {MAX_GALLERY} görsel, dosya başına en fazla 3MB.
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-700">
            Şu an: {totalGallery} / {MAX_GALLERY}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={onFileChange}
          />
          <div
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-10 text-center text-sm text-zinc-600 hover:border-zinc-400"
          >
            Görselleri buraya sürükleyin veya seçmek için tıklayın
          </div>
          {(existingGallery.length > 0 || newFiles.length > 0) && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {existingGallery.map((url) => (
                <div key={url} className="relative aspect-square overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeExisting(url)}
                    className="absolute right-1 top-1 rounded-lg bg-red-600 px-2 py-1 text-xs text-white"
                  >
                    Sil
                  </button>
                </div>
              ))}
              {newFiles.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="relative aspect-square overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={URL.createObjectURL(f)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewFile(idx)}
                    className="absolute right-1 top-1 rounded-lg bg-red-600 px-2 py-1 text-xs text-white"
                  >
                    Sil
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </fieldset>

      {!isLocked ? (
        <>
          <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
            <div className="text-sm font-semibold text-zinc-950">Gönder ve kilitle</div>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              Tüm bilgileri kontrol ettikten sonra aşağıdaki düğmeyi kullanın. Gönderdiğinizde form
              ekibimize iletilir ve <b>bu link üzerinden tekrar düzenlenemez</b>. Eksik veya yanlış bir
              şey varsa önce üstteki <b>Kaydet</b> ile taslak halinde bırakıp düzeltmeye devam edin.
            </p>
            <button
              type="button"
              onClick={() => setFinalizeOpen(true)}
              disabled={isPending}
              className="mt-4 h-12 w-full rounded-xl border-2 border-zinc-900 bg-white px-5 text-sm font-semibold text-zinc-900 shadow-sm hover:bg-zinc-100 disabled:opacity-60 sm:w-auto"
            >
              Kaydet ve gönder
            </button>
          </div>

          {finalizeOpen ? (
            <div
              className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45 p-4 sm:items-center"
              role="dialog"
              aria-modal="true"
              aria-labelledby="install-finalize-title"
              onClick={() => setFinalizeOpen(false)}
            >
              <div
                className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <h2 id="install-finalize-title" className="text-lg font-semibold text-zinc-950">
                  Emin misiniz?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  Formu gönderdiğinizde bilgiler kaydedilir ve bu sayfa <b>kalıcı olarak kilitlenir</b>.
                  Sonrasında bu link ile tekrar düzenleme yapılamaz. Devam etmeden önce alanları gözden
                  geçirmenizi öneririz.
                </p>
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setFinalizeOpen(false)}
                    className="h-11 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={confirmFinalizeAndSubmit}
                    disabled={isPending}
                    className="h-11 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                  >
                    {isPending ? 'Gönderiliyor…' : 'Evet, gönder ve kilitle'}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </form>
  );
}
