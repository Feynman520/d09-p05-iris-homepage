/* IRIS homepage · © 2026 Sejun Ham (함세준) · MIT · https://feynman520.github.io/card/#home */
/* 관리 화면(/admin) — 관리자 한 사람이 IRIS 의 숫자를 한눈에 보는 쪽. 메뉴에 걸지 않고 검색에도 내놓지 않는다.
   들어가기 = IRIS 공용 DB(P08 허브 Supabase)의 이메일 인증번호 로그인(IRIS Cowork와 같은 방식). 새 계정은 만들지 않는다(create_user:false).
   읽기 = 함수 admin_dashboard() 하나. 서버가 "관리자 명단에 있는 계정인가"를 본다(P08 server/migrations/0007_admin.sql) —
   이 파일에는 누가 관리자인지 적혀 있지 않고, 여기의 anon 키로는 로그인 없이 아무 숫자도 읽을 수 없다.
   화면에 넣는 자료는 모두 글자(textContent)와 직접 만든 도형으로만 넣는다. 로그인 표는 이 탭이 열려 있는 동안만 둔다(sessionStorage).
   그림의 규칙: 그래프마다 계열 하나 · 색은 강조색 하나 · 막대는 24px 안쪽에 끝만 둥글게 · 선은 2px · 상태색은 기호와 글을 함께. */
(function () {
  'use strict';
  var HUB = { url: 'https://bgintjgktcajltvmtpia.supabase.co', anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJnaW50amdrdGNhamx0dm10cGlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyMTc0NTQsImV4cCI6MjEwNDc5MzQ1NH0.X-b7j6cYkgG0rr_K5eOkT_Sxyzw3foYDnxbdMIi2AUo' };
  var KEY = 'iris-admin-session';
  var NOT_YET = '아직 못 셈';
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
  var S = function (tag, attrs, text) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = String(text); return e; };
  var clear = function (node) { while (node.firstChild) node.removeChild(node.firstChild); return node; };
  var isNum = function (v) { return typeof v === 'number' && isFinite(v); };
  var num = function (v) { return isNum(v) ? v.toLocaleString('ko-KR') : NOT_YET; };
  var mail = '', last = null;

  // ---------- 로그인 표 ----------
  function load() { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(s) {
    try {
      if (!s) return sessionStorage.removeItem(KEY);
      sessionStorage.setItem(KEY, JSON.stringify({ access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600) }));
    } catch (e) { /* 저장이 막힌 브라우저 — 이번 화면에서만 쓴다 */ }
  }
  function auth(path, body) {
    return fetch(HUB.url + '/auth/v1/' + path, { method: 'POST', headers: { apikey: HUB.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); });
  }
  function fresh(s) {
    if (!s || !s.access_token) return Promise.resolve(null);
    if ((s.expires_at || 0) - 60 > Date.now() / 1000) return Promise.resolve(s);
    if (!s.refresh_token) return Promise.resolve(null);
    return auth('token?grant_type=refresh_token', { refresh_token: s.refresh_token }).then(function (r) {
      if (!r.ok || !r.body.access_token) return null;
      save(r.body); return load() || r.body;
    }).catch(function () { return null; });
  }

  // ---------- 화면 바꾸기 ----------
  function say(text, bad) { var m = $('ad-msg'); m.textContent = text || ''; m.className = 'ad-msg' + (bad ? ' bad' : ''); }
  function showLogin(text, bad) {
    $('ad-dash').hidden = true; $('ad-login').hidden = false;
    $('ad-form-mail').hidden = false; $('ad-form-code').hidden = true; $('ad-code').value = '';
    say(text, bad);
  }
  function busy(btn, on, label) { btn.disabled = on; if (label) btn.textContent = label; }

  $('ad-form-mail').addEventListener('submit', function (ev) {
    ev.preventDefault();
    mail = $('ad-mail').value.trim().toLowerCase();
    if (!mail) return;
    busy($('ad-send'), true, '보내는 중');
    auth('otp', { email: mail, create_user: false }).then(function (r) {
      busy($('ad-send'), false, '인증번호 받기');
      if (r.status === 429) return say('잠시 뒤에 다시 해 주세요(요청이 너무 잦습니다).', true);
      // 계정이 있는지 없는지는 화면에 드러내지 않는다 — 어느 쪽이든 같은 글을 보인다.
      $('ad-form-mail').hidden = true; $('ad-form-code').hidden = false; $('ad-code').focus();
      say('인증번호 6자리를 메일로 보냈습니다. 계정이 있는 이메일에만 갑니다.');
    }).catch(function () { busy($('ad-send'), false, '인증번호 받기'); say('보내지 못했습니다. 인터넷 연결을 확인해 주세요.', true); });
  });
  $('ad-again').addEventListener('click', function () { showLogin(''); $('ad-mail').focus(); });
  $('ad-form-code').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var code = $('ad-code').value.replace(/\D/g, '');
    if (code.length !== 6) return say('인증번호 6자리를 적어 주세요.', true);
    busy($('ad-enter'), true, '확인 중');
    auth('verify', { type: 'email', email: mail, token: code }).then(function (r) {
      busy($('ad-enter'), false, '들어가기');
      if (!r.ok || !r.body.access_token) return say('인증번호가 맞지 않거나 시간이 지났습니다.', true);
      save(r.body); open();
    }).catch(function () { busy($('ad-enter'), false, '들어가기'); say('확인하지 못했습니다. 인터넷 연결을 확인해 주세요.', true); });
  });
  $('ad-out').addEventListener('click', function () {
    var s = load(); save(null); last = null;
    if (s && s.access_token) fetch(HUB.url + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: HUB.anonKey, Authorization: 'Bearer ' + s.access_token } }).catch(function () {});
    showLogin('나갔습니다.');
  });
  $('ad-reload').addEventListener('click', function () { open(); });

  // ---------- 읽기 ----------
  function open() {
    fresh(load()).then(function (s) {
      if (!s) { save(null); return showLogin(''); }
      busy($('ad-reload'), true);
      return fetch(HUB.url + '/rest/v1/rpc/admin_dashboard', { method: 'POST', headers: { apikey: HUB.anonKey, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: '{}' })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); })
        .then(function (r) {
          busy($('ad-reload'), false);
          if (r.ok && r.body && r.body.schema === 1) { last = r.body; return paint(r.body); }
          if (r.status === 401) { save(null); return showLogin('다시 들어와 주세요(로그인 시간이 지났습니다).'); }
          if (r.status === 403 || /not_admin/.test(JSON.stringify(r.body || ''))) { save(null); return showLogin('관리자 계정이 아닙니다.', true); }
          if ($('ad-dash').hidden) showLogin('숫자를 읽지 못했습니다. 잠시 뒤에 다시 해 주세요.', true);
          else $('ad-when').textContent = '읽지 못했습니다 — 잠시 뒤에 다시';
        });
    }).catch(function () {
      busy($('ad-reload'), false);
      if ($('ad-dash').hidden) showLogin('숫자를 읽지 못했습니다. 인터넷 연결을 확인해 주세요.', true);
      else $('ad-when').textContent = '읽지 못했습니다 — 인터넷 연결 확인';
    });
  }

  // ---------- 그림의 부품 ----------
  var ICON = {
    current: 'M3.5 8.5l3 3 6-6.5', warning: 'M8 3.5v6M8 12v.5', error: 'M4.5 4.5l7 7M11.5 4.5l-7 7', waiting: 'M8 4.5V8l2.5 1.5'
  };
  function icon(state) { var s = S('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }); s.appendChild(S('path', { d: ICON[state] || ICON.waiting })); return s; }
  var WORD = { current: '좋음', warning: '살펴볼 것', error: '고장', waiting: '대기' };

  // 떠다니는 값 풍선(그래프 위에 올리면 그 날의 값)
  var tip = $('ad-tip');
  function showTip(ev, label, value) {
    clear(tip); tip.appendChild(el('span', null, label)); tip.appendChild(document.createTextNode(value)); tip.hidden = false;
    var x = ev.clientX + 14, y = ev.clientY - 34, w = tip.offsetWidth;
    if (x + w > window.innerWidth - 8) x = ev.clientX - w - 14;
    tip.style.left = x + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() { tip.hidden = true; }

  function niceMax(v) { if (v <= 4) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

  /** 작은 선(숫자 칸 · 숫자 아홉). vals 가운데 수가 아닌 것은 건너뛴다. 점이 하나면 점만. */
  function spark(vals, h) {
    var pts = []; vals.forEach(function (v, i) { if (isNum(v)) pts.push([i, v]); });
    // 선은 칸의 폭에 맞춰 늘어나고(끝점까지 늘어나 찌그러지지 않게) 끝점은 따로 둥근 점으로 얹는다.
    var W = 200, H = h || 30, box = el('div', 'ad-sparkbox'); box.style.height = H + 'px';
    if (pts.length < 2) {   // 점이 하나뿐이면 선을 그릴 수 없다 — 쌓이는 중이라고만 알린다
      box.className = 'ad-sparkbox few'; if (pts.length) box.appendChild(el('span', 'dot one')); box.appendChild(el('span', 'few-t', pts.length ? '주마다 쌓이는 중' : ''));
      return box;
    }
    var s = S('svg', { 'class': 'ad-spark', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    var max = Math.max.apply(null, pts.map(function (p) { return p[1]; })), min = Math.min.apply(null, pts.map(function (p) { return p[1]; }));
    var span = max - min || 1, n = Math.max(vals.length - 1, 1), padX = 3;   // padX = 끝점의 반지름만큼(선이 점의 가운데에서 끝나게)
    var X = function (i) { return padX + (W - padX * 2) * i / n; }, Y = function (v) { return H - 6 - (H - 12) * (max === min ? .5 : (v - min) / span); };
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
    s.appendChild(S('path', { 'class': 'w', d: d + ' L' + X(pts[pts.length - 1][0]).toFixed(1) + ' ' + H + ' L' + X(pts[0][0]).toFixed(1) + ' ' + H + ' Z' }));
    s.appendChild(S('path', { 'class': 'l', d: d, 'vector-effect': 'non-scaling-stroke' }));
    box.appendChild(s);
    var e = pts[pts.length - 1], dot = el('span', 'dot');
    dot.style.left = (X(e[0]) / W * 100) + '%'; dot.style.top = Y(e[1]) + 'px'; box.appendChild(dot);
    return box;
  }

  /** 날짜별 그래프(선 + 엷은 면 또는 막대). 계열 하나. 올리면 세로선과 값 풍선. days = [{day, v}] */
  function plot(box, days, kind, unitName, blank) {
    clear(box);
    var W = Math.max(280, box.clientWidth || 600), H = kind === 'col' ? 120 : 170, L = 30, R = 8, T = 10, B = 22;
    var vals = days.map(function (d) { return d.v; }), top = niceMax(Math.max.apply(null, vals.concat([0])));
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, height: H, role: 'img', 'aria-label': unitName + ' — 지난 ' + days.length + '일' });
    var X = function (i) { return L + (W - L - R) * (days.length === 1 ? .5 : i / (days.length - 1)); }, Y = function (v) { return T + (H - T - B) * (1 - v / top); };
    [0, top / 2, top].forEach(function (t) {
      svg.appendChild(S('line', { 'class': t ? 'grid' : 'base', x1: L, x2: W - R, y1: Y(t) + .5, y2: Y(t) + .5 }));
      svg.appendChild(S('text', { x: L - 6, y: Y(t) + 4, 'text-anchor': 'end' }, t >= 10000 ? (t / 1000) + 'K' : t.toLocaleString('ko-KR')));
    });
    [0, Math.floor((days.length - 1) / 2), days.length - 1].forEach(function (i, k) {
      svg.appendChild(S('text', { x: X(i), y: H - 5, 'text-anchor': k === 0 ? 'start' : k === 2 ? 'end' : 'middle' }, days[i].day.slice(5).replace('-', '/')));
    });
    var any = vals.some(function (v) { return v > 0; });
    var marks = [];
    if (any && kind === 'col') {
      var bw = Math.min(24, Math.max(3, (W - L - R) / days.length - 2));
      days.forEach(function (d, i) {
        var h = (H - T - B) * d.v / top; if (d.v <= 0) { marks.push(null); return; }
        h = Math.max(h, 2); var x = X(i) - bw / 2, y = H - B - h, r = Math.min(4, bw / 2, h);
        var p = S('path', { 'class': 'col', d: 'M' + x.toFixed(1) + ' ' + (H - B) + ' V' + (y + r).toFixed(1) + ' Q' + x.toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + r).toFixed(1) + ' ' + y.toFixed(1) + ' H' + (x + bw - r).toFixed(1) + ' Q' + (x + bw).toFixed(1) + ' ' + y.toFixed(1) + ' ' + (x + bw).toFixed(1) + ' ' + (y + r).toFixed(1) + ' V' + (H - B) + ' Z' });
        svg.appendChild(p); marks.push(null);
      });
    } else if (any) {
      var d = days.map(function (p, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1); }).join(' ');
      svg.appendChild(S('path', { 'class': 'wash', d: d + ' L' + X(days.length - 1).toFixed(1) + ' ' + (H - B) + ' L' + X(0).toFixed(1) + ' ' + (H - B) + ' Z' }));
      svg.appendChild(S('path', { 'class': 'line', d: d }));
      var e = days.length - 1;
      svg.appendChild(S('circle', { 'class': 'dot', cx: X(e), cy: Y(days[e].v), r: 4.5 }));
      svg.appendChild(S('text', { x: X(e) - 8, y: Math.max(Y(days[e].v) - 9, 10), 'text-anchor': 'end', style: 'fill:var(--ink);font-weight:600' }, num(days[e].v)));
    }
    var cross = S('line', { 'class': 'cross', y1: T, y2: H - B }), hi = S('circle', { 'class': 'dot hi', r: 4.5 });
    svg.appendChild(cross); if (kind !== 'col') svg.appendChild(hi);
    var step = (W - L - R) / Math.max(days.length - 1, 1);
    days.forEach(function (p, i) {
      var hit = S('rect', { 'class': 'hit', x: X(i) - step / 2, y: 0, width: step, height: H });
      hit.addEventListener('mousemove', function (ev) {
        cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('class', 'cross on');
        if (kind !== 'col') { hi.setAttribute('cx', X(i)); hi.setAttribute('cy', Y(p.v)); hi.setAttribute('class', 'dot hi on'); }
        showTip(ev, p.day.slice(5).replace('-', '/'), unitName + ' ' + num(p.v));
      });
      hit.addEventListener('mouseleave', function () { cross.setAttribute('class', 'cross'); hi.setAttribute('class', 'dot hi'); hideTip(); });
      svg.appendChild(hit);
    });
    box.appendChild(svg);
    if (!any) { var bl = el('div', 'blank'); bl.appendChild(el('span', null, blank)); box.appendChild(bl); }
  }

  /** 줄 막대: rows = [{name, sub, v}] — 큰 것이 위. 값은 막대 끝 옆에. */
  function bars(box, rows, emptyText, keepOrder) {
    clear(box);
    rows = rows.filter(function (r) { return isNum(r.v); });
    if (!rows.length) return box.appendChild(el('p', 'ad-empty', emptyText));
    if (!keepOrder) rows.sort(function (a, b) { return b.v - a.v; });
    var max = Math.max.apply(null, rows.map(function (r) { return r.v; }).concat([1])), ul = el('ul', 'ad-bars');
    rows.forEach(function (r) {
      var li = el('li'), nm = el('span', 'nm', r.name); nm.title = r.name;
      if (r.sub) nm.appendChild(el('small', null, r.sub));
      var tr = el('span', 'tr'), i = el('i', r.v ? null : 'zero'); if (r.v) i.style.width = Math.max(1.5, r.v / max * 100) + '%'; tr.appendChild(i);
      li.appendChild(nm); li.appendChild(tr); li.appendChild(el('span', 'v', num(r.v))); ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  function meter(pct, state, restLabel) {
    var m = el('div', 'ad-meter' + (state && state !== 'current' ? ' ' + state : '')), i = el('i');
    i.style.width = Math.max(pct > 0 ? 2 : 0, Math.min(100, pct)) + '%'; m.appendChild(i);
    m.setAttribute('role', 'img'); m.setAttribute('aria-label', restLabel || (Math.round(pct) + '%'));
    return m;
  }
  function kpi(box, o) {
    var k = el('div', 'ad-kpi' + (isNum(o.value) || typeof o.value === 'string' ? '' : ' na'));
    k.appendChild(el('span', 'lb', o.label));
    k.appendChild(el('b', null, isNum(o.value) ? num(o.value) : (o.value == null ? NOT_YET : o.value)));
    if (o.sub) k.appendChild(el('span', 'sub', o.sub));
    if (o.viz) { var v = el('div', 'viz'); v.appendChild(o.viz); k.appendChild(v); }
    box.appendChild(k);
  }
  function table(head, rows) {
    var wrap = el('div', 'ad-tablewrap'), t = el('table', 'ad-table'), th = el('thead'), tr = el('tr'), tb = el('tbody');
    head.forEach(function (h) { tr.appendChild(el('th', null, h)); }); th.appendChild(tr); t.appendChild(th);
    rows.forEach(function (r) {
      var row = el('tr');
      r.forEach(function (c) { var miss = c == null || c === NOT_YET; row.appendChild(el('td', miss ? 'na' : null, miss ? NOT_YET : c)); });
      tb.appendChild(row);
    });
    t.appendChild(tb); wrap.appendChild(t); return wrap;
  }
  function when(iso) { var d = new Date(iso); if (isNaN(d)) return '기록 없음'; return d.toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(0, 16); }
  function unit(v, u) { return v == null ? null : String(v) + u; }
  function addDays(day, n) { var d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

  // ---------- 그리기 ----------
  function paint(d) {
    $('ad-login').hidden = true; $('ad-dash').hidden = false;
    $('ad-when').textContent = '읽은 때 ' + when(new Date().toISOString());
    var ins = d.installs || {}, acc = d.accounts || {}, fb = d.feedback || {}, snaps = d.snapshots || {};
    var lap = snaps.laptop && snaps.laptop.body, led = snaps.ledger && snaps.ledger.body;
    var weeks = (led && led.weeks) || [], daily = ins.daily || [];

    // 맨 위: 전체 상태 · 판
    var overall = clear($('ad-overall')); overall.className = 'ad-state';
    var stale = lap ? Date.now() - new Date(snaps.laptop.updated_at).getTime() > 3 * 86400000 : false;
    if (lap) { var st = stale && lap.overall === 'current' ? 'warning' : (lap.overall || 'waiting'); overall.className = 'ad-state ' + st; overall.appendChild(icon(st)); overall.appendChild(document.createTextNode('전체 ' + (WORD[st] || st))); }
    var v = (lap && lap.versions) || {}, sv = v.stable || {}, lv = v.latest || {};
    $('ad-ver').textContent = lap ? '안정판 ' + (sv.installer || '—') + ' · 최신판 ' + (lv.installer || '없음') : '';
    $('ad-ver').hidden = !lap;

    // 단계 그림
    var stage = clear($('ad-stage')), sg = lap && lap.stage;
    if (sg && sg.names) {
      var steps = el('div', 'ad-steps');
      sg.names.forEach(function (n, i) {
        var s = el('div', 'ad-step' + (i + 1 < sg.current ? ' done' : i + 1 === sg.current ? ' now' : ''));
        s.appendChild(el('i', null, i + 1)); s.appendChild(document.createTextNode(n)); steps.appendChild(s);
      });
      stage.appendChild(steps);
      var nx = el('ul', 'ad-next');
      (sg.next || []).forEach(function (c) { var li = el('li', c.done ? 'done' : null), b = el('span', 'box'); if (c.done) b.appendChild(icon('current')); li.appendChild(b); li.appendChild(el('span', null, c.text)); nx.appendChild(li); });
      var right = el('div'); right.appendChild(el('h3', null, '다음 단계로 가려면')); right.firstChild.style.cssText = 'font-size:12.5px;color:var(--ink-3);font-weight:500;margin-bottom:4px'; right.appendChild(nx);
      stage.appendChild(right); stage.hidden = false;
    } else stage.hidden = true;

    // 숫자 칸 여섯
    var k = clear($('ad-kpis'));
    var act = daily.map(function (x) { return x.active; }), nw = daily.map(function (x) { return x['new']; });
    var some = function (a) { return a.some(function (x) { return x > 0; }); };   // 전부 0 이면 선을 그리지 않는다(평평한 선이 "변화 없음"으로 읽히지 않게)
    kpi(k, { label: '주간 활성 설치', value: ins.active_7d, sub: '지난 7일에 켠 설치', viz: some(act) ? spark(act) : null });
    kpi(k, { label: '새로 본 설치', value: ins.new_7d, sub: '지난 7일', viz: some(nw) ? spark(nw) : null });
    kpi(k, { label: '지금까지 본 설치', value: ins.total, sub: '오늘 ' + num(ins.active_today) + ' · 30일 ' + num(ins.active_30d), viz: isNum(ins.total) && ins.total > 0 ? meter(ins.active_30d / ins.total * 100, 'current', '30일 안에 켠 비율') : null });
    kpi(k, { label: '계정', value: acc.total, sub: '이달 접속 ' + num(acc.month_active) + ' · IRIS Cowork', viz: isNum(acc.total) && acc.total > 0 ? meter(acc.month_active / acc.total * 100, 'current', '이달 접속한 비율') : null });
    kpi(k, { label: '열린 의견', value: fb.open, sub: '전체 ' + num(fb.total) + ' · 지난 7일 ' + num(fb.in_7d), viz: isNum(fb.total) && fb.total > 0 ? meter((fb.total - fb.open) / fb.total * 100, fb.open ? 'warning' : 'current', '처리한 비율') : null });
    var pct = isNum(d.db_bytes) ? d.db_bytes / (500 * 1048576) * 100 : null;
    kpi(k, { label: 'DB 사용', value: pct == null ? null : (d.db_bytes / 1048576).toFixed(1) + 'MB', sub: '무료 한도 500MB · 공지 ' + num((d.notices || {}).live), viz: pct == null ? null : meter(pct, pct >= 90 ? 'error' : pct >= 70 ? 'warning' : 'current', 'DB 사용 ' + Math.round(pct) + '%') });

    // 설치 그래프 둘 · 판별 · 내려받기
    var blank = '새 판 · 공지 확인이 든 판이 나간 뒤부터 쌓입니다';
    plot($('ad-daily'), daily.map(function (x) { return { day: x.day, v: x.active }; }), 'line', '켠 설치', blank);
    plot($('ad-new'), daily.map(function (x) { return { day: x.day, v: x['new'] }; }), 'col', '처음 본 설치', blank);
    bars($('ad-faces'), Object.keys(ins.by_face || {}).map(function (f) { return { name: f, v: ins.by_face[f] }; }).slice(0, 8), '아직 기록이 없습니다');
    var lw = weeks[weeks.length - 1] || {}, repos = lw.repos || {};
    bars($('ad-dl'), Object.keys(repos).map(function (n) { return { name: n, v: repos[n].downloads }; }), '노트북이 아직 장부를 올리지 않았습니다');

    // 숫자 아홉: 작은 그림 아홉 장 + 표
    var NINE = [['n1', '주간 활성 설치', ''], ['n2', '새로 본 설치', ''], ['n3', '7일 안에 다시 켬', '%'], ['n4', '4주 뒤에도 켬', '%'], ['n5', '한 주 켠 일수', '일'],
      ['n6', '연수 밖 유입', '%'], ['n7', '계정', '', 'accounts'], ['n8', '커뮤니티 판', ''], ['n9', '의견', '', 'fb_in']];
    var nine = clear($('ad-nine')), lbox = clear($('ad-ledger'));
    $('ad-ledger-note').textContent = weeks.length ? '주마다 · ' + lw.start + ' ~ ' + String(lw.end).slice(5) + ' 주까지 · ' + weeks.length + '주' : '';
    if (weeks.length) {
      NINE.forEach(function (n, i) {
        var cur = lw[n[0]], series = weeks.map(function (w) { var x = n[3] ? w[n[3]] : w[n[0]]; return isNum(x) ? x : null; });
        var c = el('div', 'ad-n' + (cur == null ? ' na' : '')), top = el('div', 'top');
        top.appendChild(el('span', 'no', i + 1)); top.appendChild(el('span', null, n[1])); c.appendChild(top);
        var b = el('b', null, cur == null ? NOT_YET : String(cur) + n[2]);
        if (cur != null && n[0] === 'n7') b.appendChild(el('small', null, '전체 / 이달 접속'));
        if (cur != null && n[0] === 'n9') b.appendChild(el('small', null, '들어옴 / 처리'));
        c.appendChild(b);
        if (cur == null) { var w = el('div', 'wait'); w.appendChild(icon('waiting')); w.appendChild(document.createTextNode('셀 장치가 아직 없음')); c.appendChild(w); }
        else c.appendChild(spark(series, 34));
        nine.appendChild(c);
      });
      lbox.appendChild(table(['주(월 ~ 일)', '1 주간 활성 설치', '2 새로 본 설치', '3 7일 안에 다시 켬', '4 4주 뒤에도 켬', '5 한 주 켠 일수', '6 연수 밖 유입', '7 계정(전체 / 이달)', '8 커뮤니티 판', '9 의견(들어옴 / 처리)', '내려받기(GitHub 누적)'],
        weeks.slice().reverse().map(function (w) {
          return [w.start + ' ~ ' + String(w.end).slice(5), unit(w.n1, ''), unit(w.n2, ''), unit(w.n3, '%'), unit(w.n4, '%'), unit(w.n5, '일'), unit(w.n6, '%'), unit(w.n7, ''), unit(w.n8, ''), unit(w.n9, ''), unit(w.downloads, '')];
        })));
    } else nine.appendChild(el('p', 'ad-empty', '노트북이 아직 장부를 올리지 않았습니다.'));

    // 살펴볼 곳: 상태 등 · 백업 날짜 띠 · 올리지 않은 커밋
    var checks = clear($('ad-checks')), days = clear($('ad-days')), rp = clear($('ad-repos')), todo = clear($('ad-todo'));
    if (lap) {
      $('ad-laptop-note').textContent = '노트북이 올린 때 ' + when(snaps.laptop.updated_at) + (stale ? ' · 사흘 넘게 새 요약이 없습니다' : '');
      (lap.checks || []).forEach(function (c) {
        var card = el('div', 'ad-light'), ic = el('span', 'ad-ic ' + (c.state || '')); ic.appendChild(icon(c.state)); ic.title = WORD[c.state] || '';
        var tx = el('div', 'tx'); if (c.group) tx.appendChild(el('small', null, c.group)); tx.appendChild(el('b', null, c.name)); tx.appendChild(el('span', null, (WORD[c.state] ? WORD[c.state] + ' · ' : '') + c.text));
        card.appendChild(ic); card.appendChild(tx); checks.appendChild(card);
      });
      var have = {}; (lap.backup_days || []).forEach(function (x) { have[x] = 1; });
      var strip = el('div', 'ad-days'), today = d.today, n = 0;
      for (var i = 13; i >= 0; i -= 1) {
        var day = addDays(today, -i), c = el('i', (have[day] ? 'on' : '') + (i === 0 ? ' today' : '')); if (have[day]) n += 1;
        c.title = day.slice(5).replace('-', '/') + (have[day] ? ' 백업 있음' : ' 백업 없음'); strip.appendChild(c);
      }
      strip.setAttribute('role', 'img'); strip.setAttribute('aria-label', '지난 14일 가운데 ' + n + '일 백업 있음');
      days.appendChild(strip);
      var lb = el('div', 'ad-daylb'); lb.appendChild(el('span', null, addDays(today, -13).slice(5).replace('-', '/'))); lb.appendChild(el('span', null, '14일 가운데 ' + n + '일')); lb.appendChild(el('span', null, '오늘')); days.appendChild(lb);
      bars(rp, (lap.repos || []).map(function (r) { return { name: r.name, sub: r.branch, v: r.ahead }; }), '없음', true);
      var groups = {}, order = [];
      (lap.pending || []).forEach(function (p) { var g = p.kind || '할 일'; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(p); });
      if (!order.length) todo.appendChild(el('p', 'ad-empty', '없음'));
      order.forEach(function (g) {
        var col = el('div', 'ad-col'), h = el('h3', null, g); h.appendChild(el('em', null, groups[g].length)); col.appendChild(h);
        groups[g].forEach(function (p) { var t = el('div', 'ad-task', p.text); if (p.where) t.appendChild(el('small', null, p.where)); col.appendChild(t); });
        todo.appendChild(col);
      });
    } else {
      $('ad-laptop-note').textContent = '';
      var none = '노트북이 아직 요약을 올리지 않았습니다.';
      checks.appendChild(el('p', 'ad-empty', none)); days.appendChild(el('p', 'ad-empty', none)); rp.appendChild(el('p', 'ad-empty', none)); todo.appendChild(el('p', 'ad-empty', none));
    }
  }

  // 창 폭이 바뀌면 그래프를 그 폭으로 다시 그린다
  var rz = null;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (last && !$('ad-dash').hidden) paint(last); }, 180); });

  // 시작: 로그인 표가 있으면 바로 읽고, 없으면 들어가는 화면
  if (load()) open(); else showLogin('');
})();
