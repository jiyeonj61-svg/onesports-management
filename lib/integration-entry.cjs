function hqOrigin(env, host) {
  const configured = env.INTEGRATION_HQ_ORIGIN || '';
  // Pair only these two production aliases. No user-supplied host becomes a destination.
  if (env.VERCEL_ENV === 'production' && env.LEGACY_INTEGRATION_ENABLED === 'true'
      && typeof host === 'string' && ['community.the-onesportsmanagement.com', 'onesports-management.vercel.app'].includes(host.toLowerCase())
      && ['https://onesports-bid-manager.vercel.app', 'https://onesports-bid-manager.vercel.app/'].includes(configured)) {
    return 'https://the-onesportsmanagement.com';
  }
  return configured;
}

function staffLoginTarget(env, host) {
  if (env.LEGACY_INTEGRATION_ENABLED !== 'true') return null;
  // Scoped to the deployment environment; no production fallback for preview.
  const origin = new URL(hqOrigin(env, host));
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Invalid integrated application origin');
  return `${origin.origin}/staff/login`;
}
module.exports = { hqOrigin, staffLoginTarget };
