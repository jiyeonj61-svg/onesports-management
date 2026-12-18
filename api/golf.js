// A fixed public menu relay. No member credentials, staff credentials or arbitrary routes.
const productionHosts = new Set(['community.the-onesportsmanagement.com', 'onesports-management.vercel.app']);
module.exports = async function golf(req, res) {
  res.setHeader('Cache-Control', 'no-store, private, max-age=0');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  function error(code, message) { res.statusCode = code; return res.end(JSON.stringify({ error: message })); }
  const prod = process.env.VERCEL_ENV === 'production';
  const host = req.headers.host;
  if (!prod && !process.env.LEGACY_SITE_ID) return error(503, '예약 서비스 연결 준비 중입니다.');
  if (process.env.LEGACY_INTEGRATION_ENABLED !== 'true' ||
    (prod && (!productionHosts.has(host) || process.env.LEGACY_SITE_ID !== 'f1e30a53-8b20-4804-90ba-83fe7a1cc968'))) {
    return error(404, '지원하지 않는 단지입니다.');
  }
  if (!['GET','POST'].includes(req.method)) return error(405, '조회와 신청만 가능합니다.');
  if (req.method === 'POST' && (req.headers.origin !== 'https://' + host ||
    !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))) return error(403, '회원서비스에서 다시 신청해 주세요.');
  const query = new URL(req.url, 'https://local.invalid').searchParams;
  if ([...query.keys()].some(k => !['date','players'].includes(k))) return error(400, '조회 조건을 확인해 주세요.');
  const configured = process.env[prod ? 'API_ORIGIN_PRODUCTION' : 'API_ORIGIN_STAGING'];
  if (!configured || (!prod && configured === process.env.API_ORIGIN_PRODUCTION)) return error(503, '예약 서비스 연결 준비 중입니다.');
  try {
    const target = new URL(configured);
    if (target.protocol !== 'https:' || target.username || target.password || target.pathname !== '/' ||
        target.search || target.hash || (!prod && target.origin === new URL(process.env.API_ORIGIN_PRODUCTION).origin)) {
      return error(503, '예약 서비스 연결 설정을 확인해 주세요.');
    }
    target.pathname = '/api/integration/public/screen-golf';
    target.search = query.toString();
    const headers = { 'Content-Type':'application/json', 'Accept':'application/json' };
    if (req.method === 'POST') headers.Origin = req.headers.origin;
    let body;
    if (req.method === 'POST') {
      if (Number(req.headers['content-length']) > 24576) return error(413, '요청이 너무 큽니다.');
      if (req.body !== undefined) body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
      else {
        const chunks = []; let n = 0;
        for await (const chunk of req) {
          n += chunk.length;
          if (n > 24576) return error(413, '요청이 너무 큽니다.');
          chunks.push(chunk);
        }
        body = Buffer.concat(chunks).toString();
      }
      if (Buffer.byteLength(body) > 24576) return error(413, '요청이 너무 큽니다.');
    }
    const upstream = await fetch(target, { method:req.method, headers, body, redirect:'error', signal:AbortSignal.timeout(20000) });
    if (!upstream.headers.get('content-type')?.includes('application/json')) return error(502, '예약 서비스에 다시 접속해 주세요.');
    res.statusCode = upstream.status;
    res.end(await upstream.text());
  } catch { return error(502, '연결 상태를 확인하고 같은 화면에서 다시 시도해 주세요.'); }
};
