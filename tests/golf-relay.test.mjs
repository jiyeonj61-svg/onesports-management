import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/golf.js';

test('the golf relay pins production and strips identity headers', async t => {
  const vars = { VERCEL_ENV: 'production', LEGACY_INTEGRATION_ENABLED:'true',
    LEGACY_SITE_ID:'f1e30a53-8b20-4804-90ba-83fe7a1cc968', API_ORIGIN_PRODUCTION:'https://production.invalid',
    API_ORIGIN_STAGING:'https://test.invalid' };
  const old = { ...process.env };
  Object.assign(process.env, vars);
  t.after(() => { for (const k in vars) { if (old[k] !== undefined) process.env[k] = old[k]; else delete process.env[k]; } });
  const host = 'community.the-onesportsmanagement.com';
  const calls = [];
  t.mock.method(globalThis,'fetch',async (url,opts) => {
    calls.push({url:String(url),opts});
    return Response.json({online:false});
  });
  async function send(method,url,headers={},body) {
    const res={headers:{},setHeader(k,v){this.headers[k]=v;},end(value){this.body=JSON.parse(value);}};
    await handler({method,url,headers:{host,origin:'https://' + host,'content-type':'application/json',cookie:'mock',authorization:'mock',...headers},body},res);
    assert.match(res.headers['Cache-Control'], /no-store/);
    return res.statusCode;
  }
  assert.equal(await send('GET','/api/golf?players=2'),200);
  assert.equal(await send('POST','/api/golf',{}, {action:'lookup', key:'test'}),200);
  assert.equal(calls[0].url,'https://production.invalid/api/integration/public/screen-golf?players=2');
  assert.equal(calls[1].opts.headers.Origin,'https://' + host);
  assert.deepEqual(Object.keys(calls[1].opts.headers).sort(),['Accept','Content-Type','Origin']);
  assert.equal(await send('PATCH','/api/golf'),405);
  assert.equal(await send('GET','/api/golf?key=not-allowed'),400);
  assert.equal(await send('POST','/api/golf',{origin:'https://other.invalid'}),403);
  assert.equal(await send('GET','/api/golf',{host:'another.invalid'}),404);
  process.env.LEGACY_SITE_ID = 'other';
  assert.equal(await send('GET','/api/golf'),404);
  assert.equal(calls.length,2);
});
