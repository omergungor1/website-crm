const DEFAULT_ADMIN_EMAILS = ['omergungorco@gmail.com'];

function parseAdminEmails(envValue) {
  if (!envValue) return null;
  const emails = String(envValue)
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return emails.length ? emails : null;
}

export function getAdminEmails() {
  return (
    parseAdminEmails(process.env.ADMIN_EMAILS) ||
    DEFAULT_ADMIN_EMAILS.map((e) => e.toLowerCase())
  );
}

export function isAdminEmail(email) {
  if (!email) return false;
  return getAdminEmails().includes(String(email).toLowerCase());
}

export function isAdminUser(user) {
  return isAdminEmail(user?.email);
}

