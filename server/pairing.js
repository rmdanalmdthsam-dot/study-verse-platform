export function resolvePairingUrl({
  publicAppUrl,
  host,
  forwardedHost,
  forwardedProto,
  secure,
  vercel
}) {
  const configuredUrl = String(publicAppUrl || '').trim();
  if (configuredUrl) {
    try {
      const url = new URL(configuredUrl);
      if (url.protocol === 'https:' && !url.username && !url.password
        && url.pathname === '/' && !url.search && !url.hash) {
        return url.origin;
      }
    } catch {
      return null;
    }
    return null;
  }

  const protocol = String(forwardedProto || '').split(',')[0].trim().toLowerCase();
  if (!secure && protocol !== 'https' && !vercel) return null;

  const requestHost = String(forwardedHost || host || '').split(',')[0].trim();
  if (!requestHost || /[\s/@\\?#]/.test(requestHost)) return null;

  try {
    const url = new URL(`https://${requestHost}`);
    if (!url.hostname || url.username || url.password || url.pathname !== '/') return null;
    return url.origin;
  } catch {
    return null;
  }
}
