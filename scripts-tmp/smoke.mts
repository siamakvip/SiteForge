// Phase B end-to-end smoke test. Run against a TEMPORARY server on :3100.
// Usage: BASE=http://localhost:3100 DATABASE_URL="file:./dev.db" npx tsx scripts-tmp/smoke.mts
import { PrismaClient } from '@prisma/client';

const BASE = process.env.BASE ?? 'http://localhost:3100';
const db = new PrismaClient();

let cookie = '';
let pass = 0;
let fail = 0;

function check(name: string, cond: boolean, extra = '') {
  if (cond) { pass++; console.log(`  PASS  ${name} ${extra}`); }
  else { fail++; console.log(`  FAIL  ${name} ${extra}`); }
}

async function req(method: string, path: string, body?: unknown, raw = false) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  if (raw) return { status: res.status, text: await res.text(), res };
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, json, res };
}

async function main() {
  console.log(`# smoke against ${BASE}`);

  // ---------- 1. register fresh user ----------
  const email = `smoke-${Date.now()}@test.dev`;
  const r1 = await req('POST', '/api/auth/register', { email, password: 'Smoke1234!', name: 'Smoke Tester' });
  check('register user', r1.status === 200 || r1.status === 201, `status=${r1.status}`);

  // ---------- 2. wizard plan (async PLAN job) ----------
  const t0 = Date.now();
  const r2 = await req('POST', '/api/wizard/plan', {
    intake: {
      siteName: 'Smoke Grill',
      businessType: 'restaurant',
      description: 'Fire-cooked meals for smoke-test purposes',
      audience: 'Hungry developers',
      pages: ['home', 'about', 'menu', 'contact'],
      contentLocales: ['en'],
      domainMode: 'SUBDOMAIN',
      theme: 'dark',
      vibe: 'warm',
    },
    uploadIds: [],
  });
  const siteId = (r2.json as { siteId?: string }).siteId;
  const planJobId = (r2.json as { jobId?: string }).jobId;
  const postMs = Date.now() - t0;
  check('wizard plan returns siteId immediately', r2.status === 200 && !!siteId && !!planJobId, `status=${r2.status} siteId=${siteId} in ${postMs}ms`);
  check('plan POST is fast (<2s even in mock)', postMs < 2000, `${postMs}ms`);

  // poll the PLAN job to DONE
  let planJob: { status: string; phases: { key: string; label: string; status: string }[] } | null = null;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    const rj = await req('GET', `/api/sites/${siteId}/plan-job`);
    planJob = (rj.json as { job: { status: string; phases: { key: string; label: string; status: string }[] } }).job;
    if (planJob?.status === 'DONE' || planJob?.status === 'FAILED') break;
  }
  check('plan job reaches DONE', planJob?.status === 'DONE', `status=${planJob?.status}`);
  const planPhaseKeys = (planJob?.phases ?? []).map((p) => p.key).join(',');
  check('4 plan phases', planPhaseKeys === 'analyze,structure,content,finalize', planPhaseKeys);
  check('all plan phases DONE', (planJob?.phases ?? []).every((p) => p.status === 'DONE'));
  const shell = await db.site.findUnique({ where: { id: siteId! } });
  check('site PLANNING with specJson', shell?.status === 'PLANNING' && !!shell?.specJson, shell?.status ?? 'missing');
  const planPage = await req('GET', `/dashboard/sites/${siteId}/plan`, undefined, true);
  check('plan page renders 200', planPage.status === 200, `status=${planPage.status}`);
  const planningPage = await req('GET', `/dashboard/sites/${siteId}/planning`, undefined, true);
  check('planning page renders 200 (redirects/bounces when DONE)', planningPage.status === 200 || planningPage.status === 307, `status=${planningPage.status}`);

  // ---------- 3. confirm → build ----------
  const r3 = await req('POST', `/api/sites/${siteId}/build`);
  const jobId = (r3.json as { jobId?: string }).jobId;
  check('build enqueue', r3.status === 200 && !!jobId, `status=${r3.status}`);

  // poll job to DONE
  let job: { status: string; phases: { key: string; label: string; status: string }[] } | null = null;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    const rj = await req('GET', `/api/sites/${siteId}/job`);
    job = (rj.json as { job: { status: string; phases: { key: string; label: string; status: string }[] } }).job;
    if (job?.status === 'DONE' || job?.status === 'FAILED') break;
  }
  check('job reaches DONE', job?.status === 'DONE', `status=${job?.status}`);
  const phaseKeys = (job?.phases ?? []).map((p) => p.key).join(',');
  check('4 correct build phases', phaseKeys === 'analyze,schema,content,assemble', phaseKeys);
  check('all build phases DONE', (job?.phases ?? []).every((p) => p.status === 'DONE'));

  // ---------- 4. preview page with key ----------
  const site = await db.site.findUnique({ where: { id: siteId! } });
  check('site READY after build', site?.status === 'READY', site?.status);
  const pv = await req('GET', `/preview/${site!.ownerId}/${site!.slug}?key=${site!.previewToken}`, undefined, true);
  check('preview with key returns 200', pv.status === 200, `status=${pv.status}`);
  const heroTextOk = /Smoke Grill|Fire-cooked|fire/i.test(pv.text);
  check('preview contains hero text', heroTextOk);
  const ownerCookie = cookie;
  cookie = '';
  const pvNoKey = await req('GET', `/preview/${site!.ownerId}/${site!.slug}`, undefined, true);
  check('preview WITHOUT key blocked for stranger (404)', pvNoKey.status === 404, `status=${pvNoKey.status}`);
  cookie = ownerCookie;

  // ---------- 5. revision chat ----------
  const rc = await req('POST', `/api/sites/${siteId}/chat`, { message: 'Change the color scheme to something warmer' });
  const plan = (rc.json as { plan?: { id: string; status: string; ops: { type: string }[] } }).plan;
  check('chat creates plan PENDING', rc.status === 200 && plan?.status === 'PENDING', `status=${rc.status}`);
  check('chat plan has ops', (plan?.ops?.length ?? 0) > 0, `ops=${plan?.ops?.map((o) => o.type).join(',')}`);
  const specBefore = site!.specJson ?? '';

  // second chat while PENDING must be blocked
  const rc2 = await req('POST', `/api/sites/${siteId}/chat`, { message: 'another request while pending' });
  check('chat blocked while plan PENDING (409)', rc2.status === 409, `status=${rc2.status}`);

  // ---------- 6. apply plan ----------
  const ra = await req('POST', `/api/sites/${siteId}/plans/${plan!.id}/apply`);
  check('apply plan', ra.status === 200 && (ra.json as { applied?: boolean }).applied === true, `status=${ra.status}`);
  const siteAfter = await db.site.findUnique({ where: { id: siteId! } });
  check('specJson changed after apply', siteAfter!.specJson !== specBefore);
  check('site stays READY after apply', siteAfter!.status === 'READY', siteAfter!.status);

  // ---------- 7. extend flow ----------
  const re = await req('POST', `/api/sites/${siteId}/extend`, { description: 'Add a Courses post type with instructor, price and syllabus fields' });
  const eplan = (re.json as { plan?: { id: string; status: string; ops: { type: string }[] } }).plan;
  check('extend creates plan', re.status === 200 && eplan?.status === 'PENDING', `status=${re.status}`);
  const ea = await req('POST', `/api/sites/${siteId}/plans/${eplan!.id}/apply`);
  check('apply extend plan', ea.status === 200, `status=${ea.status}`);
  const specExtended = JSON.parse((await db.site.findUnique({ where: { id: siteId! } }))!.specJson!);
  const ct = (specExtended.contentTypes ?? []).find((c: { name: string }) => c.name === 'courses');
  check('contentType "courses" present', !!ct, `types=${(specExtended.contentTypes ?? []).map((c: { name: string }) => c.name).join(',')}`);
  check('nav has courses link', (specExtended.nav ?? []).some((n: { pageSlug: string }) => n.pageSlug === 'courses'));
  check('courses page exists with content-list', (specExtended.pages ?? []).some((p: { slug: string; sections: { type: string }[] }) =>
    p.slug === 'courses' && p.sections.some((s) => s.type === 'content-list')));
  // extended page renders
  const pvExt = await req('GET', `/preview/${site!.ownerId}/${site!.slug}/courses?key=${site!.previewToken}`, undefined, true);
  check('extended page renders 200', pvExt.status === 200, `status=${pvExt.status}`);

  // ---------- 7b. regenerate plan via the same PLAN job flow ----------
  const rg = await req('POST', `/api/sites/${siteId}/plan-job`);
  check('regenerate plan enqueues PLAN job', rg.status === 200 && !!(rg.json as { jobId?: string }).jobId, `status=${rg.status}`);
  const rc409 = await req('POST', `/api/sites/${siteId}/plan-job`);
  check('second plan job blocked while one runs (409)', rc409.status === 409, `status=${rc409.status}`);
  let regenJob: { status: string } | null = null;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 500));
    const rj = await req('GET', `/api/sites/${siteId}/plan-job`);
    regenJob = (rj.json as { job: { status: string } | null }).job;
    if (regenJob && regenJob.status !== 'QUEUED' && regenJob.status !== 'RUNNING') break;
  }
  check('regenerated PLAN job DONE', regenJob?.status === 'DONE', `status=${regenJob?.status}`);
  const afterRegen = await db.site.findUnique({ where: { id: siteId! } });
  check('site PLANNING after regenerate (spec refreshed)', afterRegen?.status === 'PLANNING' && !!afterRegen?.specJson, afterRegen?.status ?? 'missing');
  const rgQuota = await req('POST', `/api/sites/${siteId}/plan-job`);
  // still allowed here (quota not exhausted yet) — this extra job must finish
  // before the quota section flips the plan; just wait it out.
  if (rgQuota.status === 200) {
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 500));
      const rj = await req('GET', `/api/sites/${siteId}/plan-job`);
      const j = (rj.json as { job: { status: string } | null }).job;
      if (!j || (j.status !== 'QUEUED' && j.status !== 'RUNNING')) break;
    }
  } else {
    check('plan-job POST while site READY allowed', rgQuota.status === 200, `status=${rgQuota.status}`);
  }

  // ---------- 8. quota enforcement ----------
  // put user on Free plan
  const free = await db.plan.findUnique({ where: { slug: 'free' } });
  await db.subscription.updateMany({ where: { userId: site!.ownerId, status: 'ACTIVE' }, data: { status: 'CANCELED' } });
  await db.subscription.create({ data: { userId: site!.ownerId, planId: free!.id, status: 'ACTIVE', currentPeriodEnd: new Date(Date.now() + 30 * 864e5) } });
  // fake usage > 50k
  await db.aiCall.create({ data: { userId: site!.ownerId, siteId, purpose: 'chat', model: 'mock', provider: 'mock', inputTokens: 40000, outputTokens: 20000 } });
  const rq = await req('POST', `/api/sites/${siteId}/chat`, { message: 'make the headline bolder' });
  check('chat returns 402 QUOTA_EXCEEDED', rq.status === 402, `status=${rq.status}`);
  check('402 body has code', (rq.json as { code?: string }).code === 'QUOTA_EXCEEDED', JSON.stringify(rq.json).slice(0, 120));
  // plan regeneration must also 402 synchronously (no wasted job)
  const rqPlan = await req('POST', `/api/sites/${siteId}/plan-job`);
  check('plan-job POST returns 402 when quota exhausted', rqPlan.status === 402, `status=${rqPlan.status}`);

  // ---------- 8b. generic errors never leak internals ----------
  const rBad = await req('POST', '/api/wizard/plan', { intake: { siteName: 'x' } });
  check('invalid intake → 400 coded error', rBad.status === 400, `status=${rBad.status} body=${JSON.stringify(rBad.json).slice(0, 80)}`);
  const rMissing = await req('GET', '/api/sites/does-not-exist/plan-job');
  check('missing site → 404 SITE_NOT_FOUND', rMissing.status === 404, `status=${rMissing.status}`);

  // ---------- 9. admin ----------
  cookie = '';
  const rl = await req('POST', '/api/auth/login', { email: 'admin@siteforge.dev', password: 'Admin1234!' });
  check('admin login', rl.status === 200, `status=${rl.status}`);
  const aj = await req('GET', '/admin/jobs', undefined, true);
  check('/admin/jobs returns 200 for admin', aj.status === 200, `status=${aj.status}`);
  const adminJobsApi = await req('GET', '/api/admin/sites');
  check('admin sites API lists jobs data', adminJobsApi.status === 200, `status=${adminJobsApi.status}`);

  // non-owner cannot chat on someone else's site
  cookie = '';
  const ru = await req('POST', '/api/auth/register', { email: `smoke2-${Date.now()}@test.dev`, password: 'Smoke1234!', name: 'Other' });
  const ro = await req('POST', `/api/sites/${siteId}/chat`, { message: 'hijack attempt' });
  check('non-owner chat blocked', ro.status === 404 || ro.status === 403, `status=${ro.status}`);
  void ru;

  console.log(`\n# results: ${pass} passed, ${fail} failed`);
  await db.$disconnect();
  process.exit(fail > 0 ? 1 : 0);
}

main().catch(async (e) => {
  console.error('SMOKE CRASH', e);
  await db.$disconnect();
  process.exit(1);
});
