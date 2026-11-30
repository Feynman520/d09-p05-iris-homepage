/* IRIS homepage · © 2026 Sejun Ham (함세준) · MIT · https://feynman520.github.io/card/#home */
/* 관리 화면(/admin) — 관리자 한 사람이 IRIS 의 숫자를 한눈에 보는 쪽. 메뉴에 걸지 않고 검색에도 내놓지 않는다.
   들어가기 = IRIS 공용 DB(P08 허브 Supabase)의 이메일 인증번호 로그인(메신저와 같은 방식). 새 계정은 만들지 않는다(create_user:false).
   읽기 = 함수 admin_dashboard() 하나. 서버가 "관리자 명단에 있는 계정인가"를 본다(P08 server/migrations/0007_admin.sql) —
   이 파일에는 누가 관리자인지 적혀 있지 않고, 여기의 anon 키로는 로그인 없이 아무 숫자도 읽을 수 없다.
   화면에 넣는 자료는 모두 글자(textContent)로만 넣는다. 로그인 표는 이 탭이 열려 있는 동안만 둔다(sessionStorage). */
(function () {
  'use strict';
  var HUB = { url: 'https://bgintjgktcajltvmtpia.supabase.co', anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJnaW50amdrdGNhamx0dm10cGlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyMTc0NTQsImV4cCI6MjEwNDc5MzQ1NH0.X-b7j6cYkgG0rr_K5eOkT_Sxyzw3foYDnxbdMIi2AUo' };
  var KEY = 'iris-admin-session';
  var NOT_YET = '아직 못 셈';
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
  var clear = function (node) { while (node.firstChild) node.removeChild(node.firstChild); return node; };
  var num = function (v) { return typeof v === 'number' && isFinite(v) ? v.toLocaleString('ko-KR') : NOT_YET; };
  var mail = '';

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
    var s = load(); save(null);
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
          if (r.ok && r.body && r.body.schema === 1) return paint(r.body);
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

  // ---------- 그리기 ----------
  function kpi(box, value, label, small) {
    var k = el('div', 'ad-kpi' + (typeof value === 'number' ? '' : ' na'));
    k.appendChild(el('b', null, typeof value === 'number' ? num(value) : (value == null ? NOT_YET : value)));
    k.appendChild(el('span', null, label));
    if (small) k.appendChild(el('small', null, small));
    box.appendChild(k);
  }
  function svg(tag, attrs, text) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = String(text);
    return e;
  }
  function chart(box, days) {
    clear(box);
    if (!days || !days.length || !days.some(function (d) { return d.active || d.new; })) {
      return box.appendChild(el('p', 'ad-empty', '아직 기록이 없습니다 — 새 판 · 공지 확인이 든 판이 나간 뒤부터 쌓입니다.'));
    }
    var W = 720, H = 150, padB = 18, padT = 8, max = Math.max.apply(null, days.map(function (d) { return d.active; }).concat([1]));
    var s = svg('svg', { 'class': 'ad-chart', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', role: 'img', 'aria-label': '지난 30일 하루에 IRIS 를 켠 설치 수' });
    var bw = W / days.length;
    days.forEach(function (d, i) {
      var ah = (H - padB - padT) * d.active / max, nh = (H - padB - padT) * d.new / max;
      var g = svg('g', {});
      g.appendChild(svg('title', {}, d.day + ' · 켠 설치 ' + d.active + ' · 새 설치 ' + d.new));
      g.appendChild(svg('rect', { 'class': 'a', x: (i * bw + 1.5).toFixed(1), y: (H - padB - ah).toFixed(1), width: (bw - 3).toFixed(1), height: Math.max(ah, d.active ? 1 : 0).toFixed(1), rx: 1.5 }));
      if (d.new) g.appendChild(svg('rect', { 'class': 'n', x: (i * bw + 1.5).toFixed(1), y: (H - padB - nh).toFixed(1), width: ((bw - 3) / 2).toFixed(1), height: Math.max(nh, 1).toFixed(1), rx: 1.5 }));
      s.appendChild(g);
    });
    s.appendChild(svg('line', { 'class': 'axis', x1: 0, x2: W, y1: H - padB + .5, y2: H - padB + .5 }));
    s.appendChild(svg('text', { x: 2, y: H - 4 }, days[0].day.slice(5)));
    s.appendChild(svg('text', { x: W - 2, y: H - 4, 'text-anchor': 'end' }, days[days.length - 1].day.slice(5)));
    s.appendChild(svg('text', { x: 2, y: 10 }, '최대 ' + max));
    box.appendChild(s);
    var lg = el('div', 'ad-legend');
    [['var(--iris)', '켠 설치'], ['var(--iris-2)', '그날 처음 본 설치']].forEach(function (p) { var sp = el('span'); var i = el('i'); i.style.background = p[0]; sp.appendChild(i); sp.appendChild(document.createTextNode(p[1])); lg.appendChild(sp); });
    box.appendChild(lg);
  }
  function faces(box, map) {
    clear(box);
    var list = Object.keys(map || {}).map(function (k) { return [k, map[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    if (!list.length) return box.appendChild(el('p', 'ad-empty', '아직 기록이 없습니다.'));
    var max = list[0][1], ul = el('ul', 'ad-rows');
    list.slice(0, 8).forEach(function (p) {
      var li = el('li'); li.appendChild(el('span', null, p[0]));
      var bar = el('span', 'bar'), i = el('i'); i.style.width = Math.max(4, Math.round(p[1] / max * 100)) + '%'; bar.appendChild(i); li.appendChild(bar);
      li.appendChild(el('span', 'v', num(p[1]))); ul.appendChild(li);
    });
    box.appendChild(ul);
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
  function when(iso) {
    var d = new Date(iso); if (isNaN(d)) return '기록 없음';
    return d.toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(0, 16);
  }
  function unit(v, u) { return v == null ? null : String(v) + u; }

  function paint(d) {
    $('ad-login').hidden = true; $('ad-dash').hidden = false;
    $('ad-when').textContent = '읽은 때 ' + when(new Date().toISOString()) + ' · 서버의 오늘 ' + d.today;
    var ins = d.installs || {}, acc = d.accounts || {}, fb = d.feedback || {}, snaps = d.snapshots || {};
    var lap = snaps.laptop && snaps.laptop.body, led = snaps.ledger && snaps.ledger.body;

    var k = clear($('ad-kpis'));
    kpi(k, ins.active_7d, '주간 활성 설치', '지난 7일에 켠 설치');
    kpi(k, ins.active_today, '오늘 켠 설치', '새로 본 설치 ' + num(ins.new_7d) + ' (7일)');
    kpi(k, ins.total, '지금까지 본 설치', '30일 활성 ' + num(ins.active_30d));
    kpi(k, acc.total, '계정', '이달 접속 ' + num(acc.month_active) + ' · 메신저를 쓰는 사람만');
    kpi(k, fb.open, '열린 의견', '지난 7일 ' + num(fb.in_7d) + ' · 전체 ' + num(fb.total));
    kpi(k, (d.notices || {}).live, '떠 있는 공지', 'DB ' + (typeof d.db_bytes === 'number' ? (d.db_bytes / 1048576).toFixed(1) + 'MB / 500MB' : NOT_YET));

    chart($('ad-daily'), ins.daily);
    faces($('ad-faces'), ins.by_face);

    // 숫자 아홉(노트북이 주마다 받아 적어 올린 장부)
    var lbox = clear($('ad-ledger'));
    if (led && led.weeks && led.weeks.length) {
      $('ad-ledger-note').textContent = '성장 장부에서 — 노트북이 올린 때 ' + when(snaps.ledger.updated_at) + ' · "' + NOT_YET + '"은 0 이 아니라 아직 셀 장치가 없다는 뜻';
      lbox.appendChild(table(['주(월 ~ 일)', '1 주간 활성 설치', '2 새로 본 설치', '3 7일 안에 다시 켬', '4 4주 뒤에도 켬', '5 한 주 켠 일수', '6 연수 밖 유입', '7 계정(전체 / 이달)', '8 커뮤니티 판', '9 의견(들어옴 / 처리)', '내려받기(GitHub 누적)'],
        led.weeks.slice().reverse().map(function (w) {
          return [w.start + ' ~ ' + String(w.end).slice(5), unit(w.n1, ''), unit(w.n2, ''), unit(w.n3, '%'), unit(w.n4, '%'), unit(w.n5, '일'), unit(w.n6, '%'), unit(w.n7, ''), unit(w.n8, ''), unit(w.n9, ''), unit(w.downloads, '')];
        })));
    } else {
      $('ad-ledger-note').textContent = '';
      lbox.appendChild(el('p', 'ad-empty', '노트북이 아직 장부를 올리지 않았습니다.'));
    }

    // 살펴볼 곳 · 저장소 · 할 일(노트북이 하루 한 번 올린 요약)
    var checks = clear($('ad-checks')), repos = clear($('ad-repos')), todo = clear($('ad-todo'));
    var overall = $('ad-overall'); overall.className = 'ad-state'; overall.textContent = '';
    if (lap) {
      var WORD = { current: '좋음', warning: '살펴볼 것', error: '고장', waiting: '대기' };
      var stale = Date.now() - new Date(snaps.laptop.updated_at).getTime() > 3 * 86400000;
      $('ad-laptop-note').textContent = '노트북이 올린 때 ' + when(snaps.laptop.updated_at) + (stale ? ' — 사흘 넘게 새 요약이 없습니다(노트북이 꺼져 있었거나 올리기가 멈춤)' : '');
      var state = stale && lap.overall === 'current' ? 'warning' : lap.overall;
      overall.textContent = '전체 ' + (WORD[state] || state || ''); overall.className = 'ad-state ' + (state || '');
      (lap.checks || []).forEach(function (c) {
        var li = el('li'); li.appendChild(el('i', 'ad-dot ' + (c.state || '')));
        li.appendChild(el('b', null, (c.group ? c.group + ' · ' : '') + c.name)); li.appendChild(el('span', null, c.text)); checks.appendChild(li);
      });
      var v = lap.versions || {}, st = v.stable || {}, lt = v.latest || {};
      $('ad-ver').textContent = '안정판 = 설치 패키지 ' + (st.installer || '—') + ' · 창 ' + (st.face || '—') + ' · 메신저 ' + (st.messenger || '—') + '　/　최신판 = 설치 패키지 ' + (lt.installer || '없음');
      repos.appendChild(table(['저장소', '가지', '아직 올리지 않은 커밋', '커밋하지 않은 파일', '마지막 커밋'], (lap.repos || []).map(function (r) {
        return [r.name, r.branch, r.ahead == null ? '확인 못 함' : (r.ahead ? r.ahead + '개' : '없음'), r.dirty ? r.dirty + '개' : '없음', r.last];
      })));
      var groups = {}, order = [];
      (lap.pending || []).forEach(function (p) { var g = p.kind || '할 일'; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(p); });
      if (!order.length) todo.appendChild(el('p', 'ad-empty', '없음'));
      order.forEach(function (g) {
        todo.appendChild(el('h3', null, g + ' ' + groups[g].length + '건'));
        var ol = el('ol');
        groups[g].forEach(function (p) { var li = el('li', null, p.text); if (p.where) { li.appendChild(document.createTextNode(' ')); li.appendChild(el('span', null, '— ' + p.where)); } ol.appendChild(li); });
        todo.appendChild(ol);
      });
    } else {
      $('ad-laptop-note').textContent = ''; $('ad-ver').textContent = '';
      var none = '노트북이 아직 요약을 올리지 않았습니다.';
      var li = el('li'); li.appendChild(el('span', null, none)); checks.appendChild(li);
      repos.appendChild(el('p', 'ad-empty', none)); todo.appendChild(el('p', 'ad-empty', none));
    }
  }

  // 시작: 로그인 표가 있으면 바로 읽고, 없으면 들어가는 화면
  if (load()) open(); else showLogin('');
})();
