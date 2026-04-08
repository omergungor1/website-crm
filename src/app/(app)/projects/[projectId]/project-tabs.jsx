'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

function tabActive(pathname, base, href) {
  if (href === base) {
    const rest = pathname.slice(base.length);
    return rest === '' || rest === '/';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ProjectTabs({ projectId }) {
  const pathname = usePathname() || '';
  const base = `/projects/${projectId}`;

  const tabs = [
    { href: base, label: 'Genel' },
    { href: `${base}/domains`, label: 'Domain' },
    { href: `${base}/blog`, label: 'Blog' },
    { href: `${base}/install`, label: 'Kurulum Formu' },
    { href: `${base}/updates`, label: 'Güncelleme Formu' },
    { href: `${base}/messages`, label: 'Mesaj' },
    { href: `${base}/settings`, label: 'Ayarlar' },
  ];

  return (
    <div
      className="mt-4 -mb-px flex w-full min-h-0 min-w-0 flex-nowrap gap-0 overflow-x-auto overflow-y-hidden overscroll-x-contain border-b border-zinc-200 touch-pan-x"
      style={{ WebkitOverflowScrolling: 'touch' }}
    >
      {tabs.map((tab) => {
        const active = tabActive(pathname, base, tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={[
              'relative shrink-0 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm transition-colors',
              active
                ? '-mb-px border-zinc-900 font-semibold text-zinc-950'
                : 'border-transparent font-medium text-zinc-500 hover:border-zinc-300 hover:text-zinc-800',
            ].join(' ')}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
