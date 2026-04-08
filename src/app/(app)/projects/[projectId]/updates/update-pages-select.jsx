'use client';

import { useCallback, useState } from 'react';

/**
 * Kurulum formu ile uyumlu sayfa listesi; "Tüm sayfalar" üstte vurgulu.
 * "Özel" işaretlenince açıklama alanı açılır.
 */
export function UpdatePagesMultiSelect({
  pageOptions,
  defaultSelected = [],
  defaultCustomPage = '',
  customInputId = 'update-custom-page',
}) {
  const tumSayfalar = pageOptions[0] === 'Tüm sayfalar' ? pageOptions[0] : null;
  const rest = tumSayfalar ? pageOptions.slice(1) : pageOptions;

  const [tumSayfalarChecked, setTumSayfalarChecked] = useState(() =>
    tumSayfalar ? defaultSelected.includes(tumSayfalar) : false
  );

  const [ozelChecked, setOzelChecked] = useState(() => defaultSelected.includes('Özel'));

  const onOzelChange = useCallback((e) => {
    setOzelChecked(e.target.checked);
  }, []);

  const onTumSayfalarChange = useCallback((e) => {
    setTumSayfalarChecked(e.target.checked);
  }, []);

  const showPageLevel = !tumSayfalar || !tumSayfalarChecked;
  const showCustomInput = showPageLevel && ozelChecked;

  return (
    <div className="grid gap-3">
      <div className="text-sm font-medium text-zinc-700">Sayfa seç</div>

      {tumSayfalar ? (
        <label className="flex cursor-pointer gap-3 rounded-xl border-2 border-zinc-300 bg-zinc-50 p-4 shadow-sm">
          <input
            type="checkbox"
            name="pages"
            value={tumSayfalar}
            checked={tumSayfalarChecked}
            onChange={onTumSayfalarChange}
            className="mt-1 h-5 w-5 shrink-0 accent-zinc-900"
          />
          <div className="min-w-0 flex-1">
            <span className="text-sm font-semibold text-zinc-900">{tumSayfalar}</span>
            <p className="mt-1 text-xs leading-relaxed text-zinc-600">
              Değişiklik tüm sitede olacaksa bu kutuyu işaretleyin. İşaretliyken tek tek sayfa
              seçmenize gerek kalmaz.
            </p>
          </div>
        </label>
      ) : null}

      {showPageLevel ? (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3">
          <div className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
            Sayfa bazlı
          </div>
          <div className="flex flex-wrap gap-2">
            {rest.map((p) => (
              <label
                key={p}
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 shadow-sm hover:border-zinc-300"
              >
                <input
                  type="checkbox"
                  name="pages"
                  value={p}
                  defaultChecked={defaultSelected.includes(p)}
                  onChange={p === 'Özel' ? onOzelChange : undefined}
                  className="h-4 w-4 accent-zinc-900"
                />
                <span>{p}</span>
              </label>
            ))}
          </div>
        </div>
      ) : null}

      {showCustomInput ? (
        <label className="grid gap-1 text-sm">
          <span className="font-medium text-zinc-700">Özel (domain / açıklama)</span>
          <input
            id={customInputId}
            name="custom_page"
            defaultValue={defaultCustomPage}
            placeholder="Örn: landing’de hero görseli"
            className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-950 placeholder:text-zinc-500 outline-none focus:border-zinc-400"
          />
        </label>
      ) : null}
    </div>
  );
}
