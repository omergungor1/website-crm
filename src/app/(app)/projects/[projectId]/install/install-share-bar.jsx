'use client';

import { useCallback, useEffect, useState } from 'react';

export function InstallShareBar({ publicToken }) {
  const [copied, setCopied] = useState(false);
  const [fullUrl, setFullUrl] = useState('');

  const publicPath = `/install/${publicToken}`;

  useEffect(() => {
    setFullUrl(`${window.location.origin}${publicPath}`);
  }, [publicPath]);

  const copy = useCallback(async () => {
    const absolute =
      typeof window !== 'undefined'
        ? `${window.location.origin}${publicPath}`
        : publicPath;
    try {
      await navigator.clipboard.writeText(absolute);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [publicPath]);

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 sm:flex sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-zinc-600">Müşteri paylaşım linki</div>
        <p className="mt-0.5 break-all font-mono text-sm text-zinc-900" title={fullUrl || publicPath}>
          {fullUrl || 'Yükleniyor…'}
        </p>
      </div>
      <div className="mt-2 flex shrink-0 gap-2 sm:mt-0">
        <button
          type="button"
          onClick={copy}
          className="h-9 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800"
        >
          {copied ? 'Kopyalandı' : 'Linki kopyala'}
        </button>
        <a
          href={publicPath}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
        >
          Yeni sekmede aç
        </a>
      </div>
    </div>
  );
}
