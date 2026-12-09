// IRIS homepage · © 2026 Sejun Ham (함세준) · MIT · https://feynman520.github.io/card/#home
// /admin 동작 시험(2026-11-30). 네트워크는 가짜 — 실제 허브 · 메일을 건드리지 않는다.
// 들어가기(이메일 → 인증번호) · 관리자가 아닐 때 · 틀린 번호 · 시간이 지난 로그인 · 지표 그리기 · 못 세는 칸 · 자료를 글자로만 넣는지 ·
// 검색에 내놓지 않는지 · 다른 쪽에서 이 쪽으로 가는 고리가 없는지 · 허브 주소가 의견 보내기와 같은지를 본다.
//   node scripts/check-admin.cjs [캡처 폴더]      (playwright 가 없으면 SKIP 하고 0 으로 끝)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
let pw = null;
for (const c of ['playwright', path.join(process.env.APPDATA || '', 'npm/node_modules/playwright')]) { try { pw = require(c); break; } catch {} }
if (!pw) { console.log('SKIP: playwright 없음'); process.exit(0); }
const { chromium } = pw;
const root = path.join(__dirname, '..', 'site');
const out = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'iris-admin-'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const srv = http.createServer((q, r) => {
  const f = path.resolve(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
  if (!f.startsWith(path.resolve(root)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let pass = 0, fail = 0; const ok = (c, n, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${x ? ' — ' + x : ''}`); };

const day = (i) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10);
const DASH = {
  schema: 1, today: '2026-11-30',
  accounts: { total: 10, month_active: 4, new_30d: 2 },
  feedback: { total: 2, open: 2, in_7d: 1 },
  installs: { total: 1234, new_7d: 31, active_today: 87, active_7d: 412, active_30d: 690,
    daily: Array.from({ length: 30 }, (_, i) => ({ day: day(i), active: 40 + i * 2, new: i % 5 })),
    by_face: { '2.108.0': 300, '2.107.0': 100, '<img src=x onerror=window.__xss=1>': 12 } },
  notices: { live: 1, total: 3 }, messenger: { contacts: 1, waiting_messages: 0 }, db_bytes: 15002771,
  snapshots: {
    laptop: { updated_at: new Date().toISOString(), body: {
      made_at: new Date().toISOString(), overall: 'warning',
      checks: [{ group: '허브 백업', name: '받기', state: 'current', text: '마지막 성공 3시간 전' }, { group: '허브 백업', name: '드라이브 사본', state: 'warning', text: '마지막 올림 4일 전' },
        { group: '공개 금지 검사', name: '공개 저장소', state: 'current', text: '<b>깨끗</b>' }],
      versions: { stable: { installer: 'v2.0.59', face: 'v2.102.0', cowork: 'v0.4.3' }, latest: { installer: 'v2.0.67' } },
      repos: [{ name: 'P01-창', branch: 'laptop', ahead: 14, dirty: 0, last: '2026-11-30 15:49' }, { name: 'P03-IRIS Cowork', branch: 'main', ahead: 0, dirty: 2, last: '2026-11-14 15:32' }],
      pending: [{ kind: '승인 대기', text: '허브 적용', where: '"적용해"' }, { kind: '결정', text: '<script>window.__xss=1</script>방문 계수기를 달지' }, { kind: '승인 대기', text: '다음 최신판 내기' }],
      stage: { current: 2, names: ['기반', '확산', '정착', '검증', '자립', '독립'], next: [{ text: '주간 활성 설치 300 이 4주 연속', done: true }, { text: '연수 밖 유입이 절반 이상', done: false }] },
      backup_days: ['2026-11-18', '2026-11-20', '2026-11-29', '2026-11-30', '2026-10-01'] } },
    ledger: { updated_at: new Date().toISOString(), body: { weeks: [
      { start: '2026-11-16', end: '2026-11-22', n1: null, n2: null, n3: null, n4: null, n5: null, n6: null, n7: '10 / 5', n8: 0, n9: '0 / 0', downloads: 590, accounts: 10, month_active: 5, fb_in: 0, fb_done: 0, repos: { '창': { stars: 0, downloads: 110 }, '설치 패키지': { stars: 0, downloads: 460 } } },
      { start: '2026-11-23', end: '2026-11-29', n1: 412, n2: 31, n3: 48.5, n4: null, n5: 3.2, n6: null, n7: '10 / 4', n8: 0, n9: '2 / 0', downloads: 616, accounts: 10, month_active: 4, fb_in: 2, fb_done: 0, repos: { '창': { stars: 0, downloads: 118 }, '설치 패키지': { stars: 0, downloads: 474 }, 'IRIS Cowork': { stars: 0, downloads: 24 }, '허브': { stars: 0, downloads: null } } }] } },
  },
};

srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port; const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1320, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const calls = []; let otp = 'ok', verify = 'ok', dash = 'ok', lastAuth = null, outside = 0;
  await p.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.hostname === '127.0.0.1') return route.continue();
    const body = route.request().postData(); const j = body ? JSON.parse(body) : null;
    calls.push({ path: u.pathname + u.search, body: j });
    if (!/\.supabase\.co$/.test(u.hostname)) { outside += 1; return route.abort(); }
    const send = (status, obj) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(obj) });
    if (u.pathname === '/auth/v1/otp') return otp === 'rate' ? send(429, { msg: 'rate' }) : otp === 'down' ? route.abort() : otp === 'nouser' ? send(422, { msg: 'Signups not allowed for otp' }) : send(200, {});
    if (u.pathname === '/auth/v1/verify') return verify === 'bad' ? send(403, { error_code: 'otp_expired' }) : send(200, { access_token: 'tok-1', refresh_token: 'ref-1', expires_in: 3600, user: { id: 'u1' } });
    if (u.pathname === '/auth/v1/token') return send(200, { access_token: 'tok-2', refresh_token: 'ref-2', expires_in: 3600 });
    if (u.pathname === '/auth/v1/logout') return send(204, {});
    if (u.pathname === '/rest/v1/rpc/admin_dashboard') {
      lastAuth = route.request().headers().authorization;
      if (dash === 'notadmin') return send(403, { code: '42501', message: 'not_admin' });
      if (dash === 'expired') return send(401, { message: 'JWT expired' });
      if (dash === 'down') return route.abort();
      if (dash === 'empty') return send(200, { ...DASH, installs: { total: 0, new_7d: 0, active_today: 0, active_7d: 0, active_30d: 0, daily: DASH.installs.daily.map(d => ({ ...d, active: 0, new: 0 })), by_face: {} }, snapshots: {} });
      return send(200, DASH);
    }
    return send(404, {});
  });
  const url = `http://127.0.0.1:${port}/admin.html`;
  const text = (sel) => p.textContent(sel);

  // 1 처음: 들어가는 화면만
  await p.goto(url); await p.waitForTimeout(250);
  ok(await p.isVisible('#ad-login') && await p.isHidden('#ad-dash'), '처음에는 들어가는 화면만 보인다');
  ok(calls.length === 0, '로그인 전에는 서버를 부르지 않는다', `calls=${calls.length}`);

  // 2 인증번호 받기: 새 계정을 만들지 않는다 · 계정이 없어도 같은 글
  await p.fill('#ad-mail', '  Admin@Example.com '); await p.click('#ad-send'); await p.waitForTimeout(250);
  const sent = calls.find(c => c.path === '/auth/v1/otp');
  ok(sent && sent.body.email === 'admin@example.com' && sent.body.create_user === false, '인증번호 요청: 소문자 이메일 · 새 계정을 만들지 않음', JSON.stringify(sent && sent.body));
  ok(await p.isVisible('#ad-form-code') && (await text('#ad-msg')).includes('계정이 있는 이메일에만'), '번호 적는 칸이 보이고 안내가 나온다');
  await p.click('#ad-again'); otp = 'nouser'; await p.fill('#ad-mail', 'nobody@example.com'); await p.click('#ad-send'); await p.waitForTimeout(250);
  ok(await p.isVisible('#ad-form-code') && (await text('#ad-msg')).includes('계정이 있는 이메일에만') && !/없는|가입/.test(await text('#ad-msg')), '계정이 없어도 같은 글(있는지 없는지 드러내지 않는다)');
  await p.click('#ad-again'); otp = 'rate'; await p.click('#ad-send'); await p.waitForTimeout(250);
  ok(await p.isVisible('#ad-form-mail') && (await text('#ad-msg')).includes('잠시 뒤'), '요청이 잦으면 안내');
  otp = 'down'; await p.click('#ad-send'); await p.waitForTimeout(250);
  ok((await text('#ad-msg')).includes('인터넷 연결') && !(await p.isDisabled('#ad-send')), '연결 실패 → 안내 · 단추 원래대로');

  // 3 번호: 모양 · 틀림 · 관리자 아님
  otp = 'ok'; await p.fill('#ad-mail', 'admin@example.com'); await p.click('#ad-send'); await p.waitForTimeout(250);
  const before = calls.length;
  await p.fill('#ad-code', '12a'); await p.evaluate(() => document.getElementById('ad-form-code').dispatchEvent(new Event('submit', { cancelable: true }))); await p.waitForTimeout(150);
  ok(calls.length === before && (await text('#ad-msg')).includes('6자리'), '6자리가 아니면 보내지 않는다');
  verify = 'bad'; await p.fill('#ad-code', '123456'); await p.click('#ad-enter'); await p.waitForTimeout(250);
  ok((await text('#ad-msg')).includes('맞지 않거나') && await p.isHidden('#ad-dash'), '틀린 번호 → 안내 · 들어가지 않음');
  verify = 'ok'; dash = 'notadmin'; await p.click('#ad-enter'); await p.waitForTimeout(350);
  const v = calls.filter(c => c.path === '/auth/v1/verify').pop();
  ok(v && v.body.type === 'email' && v.body.token === '123456' && v.body.email === 'admin@example.com', '번호 확인 요청의 값', JSON.stringify(v && v.body));
  ok(await p.isHidden('#ad-dash') && (await text('#ad-msg')).includes('관리자 계정이 아닙니다'), '관리자가 아니면 들어가지 못한다');
  ok((await p.evaluate(() => sessionStorage.getItem('iris-admin-session'))) === null, '관리자가 아니면 로그인 표를 지운다');

  // 4 들어가기 → 지표
  dash = 'ok'; await p.fill('#ad-mail', 'admin@example.com'); await p.click('#ad-send'); await p.waitForTimeout(200);
  await p.fill('#ad-code', '654321'); await p.click('#ad-enter'); await p.waitForTimeout(450);
  ok(await p.isVisible('#ad-dash') && await p.isHidden('#ad-login'), '관리자 → 지표 화면');
  ok(lastAuth === 'Bearer tok-1', '숫자는 로그인한 표로 읽는다(anon 키로 읽지 않는다)', String(lastAuth));
  const kp = await p.$$eval('.ad-kpi b', els => els.map(e => e.textContent));
  ok(kp.length === 6 && kp[0] === '412' && kp[1] === '31' && kp[2] === '1,234' && kp[3] === '10' && kp[4] === '2' && kp[5] === '14.3MB', '숫자 칸 여섯', kp.join(' | '));
  ok((await p.$$('.ad-kpi .ad-spark path.l')).length === 2 && (await p.$$('.ad-kpi .ad-meter')).length === 4, '숫자 칸의 작은 선 둘 · 막대 넷');
  // 그림: 단계 · 선 그래프 · 막대 그래프 · 줄 막대 · 날짜 띠
  ok((await p.$$('.ad-step')).length === 6 && (await text('.ad-step.now')).includes('확산') && (await p.$$('.ad-step.done')).length === 1 && (await p.$$('.ad-next li.done')).length === 1, '단계 그림: 지금 단계 · 지난 단계 · 다음 조건의 체크');
  ok((await p.$$('#ad-daily path.line')).length === 1 && (await p.$$('#ad-daily rect.hit')).length === 30, '켠 설치: 선 하나 · 날짜 30칸');
  ok((await p.$$('#ad-new path.col')).length === 24, '처음 본 설치: 0 이 아닌 날만 막대(24개)');
  const colW = await p.$eval('#ad-new path.col', e => e.getBBox().width);
  ok(colW <= 24.5, '막대 굵기는 24px 안쪽', `${colW.toFixed(1)}px`);
  ok((await p.$$('#ad-daily .blank, #ad-new .blank')).length === 0, '자료가 있으면 빈 안내가 없다');
  await p.hover('#ad-daily rect.hit:nth-of-type(10)'); await p.waitForTimeout(120);
  ok(await p.isVisible('#ad-tip') && /켠 설치 \d+/.test(await text('#ad-tip')), '그래프에 올리면 그 날의 값이 뜬다', await text('#ad-tip'));
  await p.mouse.move(5, 5); await p.waitForTimeout(80);
  ok((await text('#ad-faces')).includes('2.108.0') && (await p.$$('#ad-faces li')).length === 3, '판별 설치: 줄 막대 셋');
  const dl = await p.$$eval('#ad-dl li', lis => lis.map(li => li.querySelector('.nm').textContent + '=' + li.querySelector('.v').textContent));
  ok(dl.length === 3 && dl[0] === '설치 패키지=474' && dl[2] === 'IRIS Cowork=24', '내려받기: 큰 것이 위 · 수가 없는 저장소는 뺀다', dl.join(' '));
  ok((await p.$$('.ad-n')).length === 9 && (await p.$$('.ad-n.na')).length === 2 && (await p.$$('.ad-n .ad-sparkbox')).length === 7, '숫자 아홉: 그림 아홉 장(못 세는 둘은 점선 칸)');
  ok((await p.$$('.ad-n .ad-spark')).length === 3 && (await p.$$('.ad-n .ad-sparkbox.few')).length === 4 && (await text('.ad-n:nth-child(1) .ad-sparkbox')).includes('쌓이는 중'), '숫자 아홉: 두 주 넘게 쌓인 것만 선 · 한 주뿐이면 "쌓이는 중"');
  const dotBox = await p.$eval('.ad-kpi .ad-sparkbox .dot', e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; });
  ok(Math.abs(dotBox[0] - dotBox[1]) < 0.5 && dotBox[0] >= 8, '작은 선의 끝점은 둥글다(늘어나 찌그러지지 않는다)', dotBox.join('×'));
  const icBox = await p.$eval('#ad-checks .ad-ic svg', e => { const r = e.getBoundingClientRect(), c = e.parentElement.getBoundingClientRect(); return [Math.abs((r.left + r.width / 2) - (c.left + c.width / 2)), Math.abs((r.top + r.height / 2) - (c.top + c.height / 2))]; });
  ok(icBox[0] < 1.5 && icBox[1] < 1.5, '상태 등의 기호는 동그라미 가운데에 있다', icBox.map(x => x.toFixed(1)).join(','));
  const n1 = await text('.ad-n:nth-child(1) b'), n4 = await text('.ad-n:nth-child(4) b'), n8 = await text('.ad-n:nth-child(8) b');
  ok(n1 === '412' && n4 === '아직 못 셈' && n8 === '0', '숫자 아홉: 값 · "아직 못 셈" · 0 은 0', `${n1} | ${n4} | ${n8}`);
  const rows = await p.$$eval('#ad-ledger tbody tr', trs => trs.map(tr => [...tr.children].map(td => td.textContent)));
  ok(rows.length === 2 && rows[0][0].startsWith('2026-11-23') && rows[0][1] === '412' && rows[0][3] === '48.5%' && rows[0][5] === '3.2일' && rows[1][1] === '아직 못 셈', '표로 보기: 최근 주가 위 · 단위 · 못 세는 칸', JSON.stringify(rows[0]));
  ok(await p.isHidden('#ad-ledger table') && (await p.$$('details.ad-tbl summary')).length === 1, '표는 접혀 있다(「표로 보기」)');
  ok((await text('#ad-overall')).includes('살펴볼 것') && (await p.$$('#ad-overall svg')).length === 1, '전체 상태: 색 + 기호 + 글');
  const lights = await p.$$eval('#ad-checks .ad-light', ls => ls.map(l => l.querySelector('.ad-ic').className + '|' + l.querySelector('span:last-child').textContent));
  ok(lights.length === 3 && lights[1].includes('warning') && lights[1].includes('살펴볼 것') && lights.every(l => /svg|ad-ic/.test(l)), '상태 등 셋: 색만이 아니라 글도 함께', lights[1]);
  ok((await p.$$('.ad-days i')).length === 14 && (await p.$$('.ad-days i.on')).length === 4 && (await text('.ad-daylb')).includes('14일 가운데 4일'), '백업 날짜 띠: 14칸 가운데 4일(14일 밖의 날은 세지 않는다)');
  const rp = await p.$$eval('#ad-repos li', lis => lis.map(li => li.querySelector('.v').textContent));
  ok(rp.join(',') === '14,0' && (await text('#ad-ver')).includes('v2.0.67'), '올리지 않은 커밋: 줄 막대 · 판 번호', rp.join(','));
  const cols = await p.$$eval('#ad-todo .ad-col h3', hs => hs.map(h => h.textContent));
  ok(cols.length === 2 && cols[0] === '승인 대기2' && (await p.$$('#ad-todo .ad-task')).length === 3, '할 일: 갈래별 칸과 개수', cols.join(' '));
  // 자료는 글자로만: 꾸밈 글자가 그대로 보이고 실행되지 않는다
  ok((await p.evaluate(() => window.__xss)) === undefined && (await p.$$('#ad-dash script, #ad-dash img, #ad-checks b b')).length === 0, '자료의 꾸밈 · 스크립트는 실행되지 않는다(글자로만 넣는다)');
  ok((await text('#ad-todo')).includes('<script>') && (await text('#ad-checks')).includes('<b>깨끗</b>'), '꾸밈 글자가 글자 그대로 보인다');
  ok(!/@/.test(await text('#ad-dash')), '지표 화면에 이메일이 없다');
  await p.screenshot({ path: path.join(out, 'admin-dash.png'), fullPage: true });

  // 5 새로 고침 · 로그인 시간이 지남 · 표를 새로 받기
  const n0 = calls.filter(c => c.path === '/rest/v1/rpc/admin_dashboard').length;
  await p.click('#ad-reload'); await p.waitForTimeout(300);
  ok(calls.filter(c => c.path === '/rest/v1/rpc/admin_dashboard').length === n0 + 1, '새로 고침 = 다시 읽기');
  dash = 'down'; await p.click('#ad-reload'); await p.waitForTimeout(300);
  ok(await p.isVisible('#ad-dash') && (await text('#ad-when')).includes('읽지 못했습니다'), '읽기 실패: 앞의 숫자는 그대로 두고 알린다');
  await p.evaluate(() => { const s = JSON.parse(sessionStorage.getItem('iris-admin-session')); s.expires_at = 1; sessionStorage.setItem('iris-admin-session', JSON.stringify(s)); });
  dash = 'ok'; await p.reload(); await p.waitForTimeout(450);
  ok(calls.some(c => c.path.startsWith('/auth/v1/token') && c.body.refresh_token === 'ref-1') && lastAuth === 'Bearer tok-2' && await p.isVisible('#ad-dash'), '표가 낡았으면 새로 받아 이어 간다');
  dash = 'expired'; await p.click('#ad-reload'); await p.waitForTimeout(300);
  ok(await p.isVisible('#ad-login') && (await text('#ad-msg')).includes('다시 들어와'), '서버가 로그인 시간이 지났다고 하면 들어가는 화면으로');

  // 6 아직 아무것도 없을 때(설치 0 · 노트북 요약 없음)
  dash = 'empty'; await p.fill('#ad-mail', 'admin@example.com'); await p.click('#ad-send'); await p.waitForTimeout(200);
  await p.fill('#ad-code', '111111'); await p.click('#ad-enter'); await p.waitForTimeout(450);
  ok((await text('#ad-daily .blank')).includes('나간 뒤부터 쌓입니다') && (await text('#ad-nine')).includes('아직 장부를 올리지') && (await text('#ad-todo')).includes('아직 요약을 올리지'), '빈 상태의 안내 셋');
  ok((await p.$$('#ad-daily path.line, #ad-new path.col')).length === 0 && (await p.$$('#ad-daily line.base')).length === 1 && await p.isHidden('#ad-stage'), '빈 상태: 축만 그리고 선 · 막대는 없다 · 단계 그림은 숨는다');
  ok((await p.$$('.ad-kpi .ad-sparkbox')).length === 0, '빈 상태: 전부 0 인 작은 선은 그리지 않는다');
  const kp0 = await p.$$eval('.ad-kpi b', els => els.map(e => e.textContent));
  ok(kp0[0] === '0' && kp0[2] === '0', '0 은 "아직 못 셈"이 아니라 0 으로 보인다', kp0.join(' | '));
  await p.screenshot({ path: path.join(out, 'admin-empty.png'), fullPage: true });

  // 7 나가기
  await p.click('#ad-out'); await p.waitForTimeout(250);
  ok(await p.isVisible('#ad-login') && (await p.evaluate(() => sessionStorage.getItem('iris-admin-session'))) === null && calls.some(c => c.path.startsWith('/auth/v1/logout')), '나가기: 표를 지우고 서버에도 알린다');

  // 8 작은 화면에서 옆으로 넘치지 않는다
  await p.setViewportSize({ width: 390, height: 800 }); dash = 'ok';
  await p.fill('#ad-mail', 'admin@example.com'); await p.click('#ad-send'); await p.waitForTimeout(200); await p.fill('#ad-code', '222222'); await p.click('#ad-enter'); await p.waitForTimeout(450);
  const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(over <= 1, '휴대폰 폭에서 쪽이 옆으로 넘치지 않는다', `넘침 ${over}px`);
  await p.screenshot({ path: path.join(out, 'admin-phone.png'), fullPage: true });

  // 9 파일로 보는 것: 검색에 내놓지 않음 · 다른 쪽에 고리 없음 · 허브 주소 = 의견 보내기와 같음 · 관리자가 누구인지 적혀 있지 않음
  const html = fs.readFileSync(path.join(root, 'admin.html'), 'utf8'), js = fs.readFileSync(path.join(root, 'admin.js'), 'utf8');
  ok(/<meta name="robots" content="noindex, nofollow/.test(html), '검색에 내놓지 않는다(noindex)');
  const others = fs.readdirSync(root).filter(f => /\.(html|js)$/.test(f) && !/^admin\./.test(f));
  ok(others.every(f => !/["'(/]admin(\.html)?["')#?]/.test(fs.readFileSync(path.join(root, f), 'utf8'))), '다른 쪽 · 메뉴에 이 쪽으로 가는 고리가 없다');
  const hubOf = (t) => (t.match(/var HUB = (\{ url: '[^']+', anonKey: '[^']+' \});/) || [])[1];
  ok(!!hubOf(js) && hubOf(js) === hubOf(fs.readFileSync(path.join(root, 'feedback.js'), 'utf8')), '허브 주소 · anon 키가 의견 보내기와 같다');
  ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/.test(html + js.replace(/https?:\/\/\S+/g, '')), '코드에 이메일 주소가 없다(누가 관리자인지 적혀 있지 않다)');
  ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(js), '자료를 넣는 데 innerHTML 을 쓰지 않는다');
  ok(!/localStorage/.test(js) && /sessionStorage/.test(js), '로그인 표는 탭이 열려 있는 동안만 둔다');
  ok(outside === 0, '허브 말고 다른 곳을 부르지 않는다', `바깥 호출 ${outside}`);
  ok(errs.length === 0, '페이지 오류 0', errs.join(' / '));
  await b.close(); srv.close();
  console.log(`${pass} passed, ${fail} failed`); console.log(`캡처: ${out}`);
  process.exit(fail ? 1 : 0);
});
