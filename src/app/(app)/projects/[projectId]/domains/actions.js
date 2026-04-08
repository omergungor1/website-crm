'use server';

import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/current-user';
import { createDomain, deleteDomain, setPrimaryDomain } from '@/lib/data/domains';

function normalizeDomain(raw) {
  const d = String(raw || '').trim().toLowerCase();
  return d.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
}

function isValidDomain(domain) {
  if (!domain) return false;
  if (/[ğüşöçıİĞÜŞÖÇ]/i.test(domain)) return false;
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return false;
  return true;
}

export async function addDomainAction(projectId, formData) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const domain = normalizeDomain(formData.get('domain'));
  if (!isValidDomain(domain)) {
    redirect(`/projects/${projectId}/domains?error=Geçersiz%20domain.`);
  }

  await createDomain(user, projectId, domain);
  redirect(`/projects/${projectId}/domains?added=1`);
}

export async function deleteDomainAction(projectId, domainId) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  await deleteDomain(user, projectId, domainId);
  redirect(`/projects/${projectId}/domains?deleted=1`);
}

export async function setPrimaryDomainAction(projectId, domainId) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  await setPrimaryDomain(user, projectId, domainId);
  redirect(`/projects/${projectId}/domains?primary=1`);
}

