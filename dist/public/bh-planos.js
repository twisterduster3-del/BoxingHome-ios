/* Boxing Home — Planos: construtor de treinos com exercícios do catálogo, execução e histórico. Criado por Duarte. */
(function () {
  'use strict';
  var KP = 'boxing-home:exercise-plans', K_PROG = 'boxing-home:progress';
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function iso(n) { return new Date(n).toISOString().slice(0, 10); }
  function uid(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function clamp(v, a, b, d) { v = Number(v); if (!isFinite(v)) v = d; return Math.max(a, Math.min(b, Math.round(v))); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- dados ---------- */
  function load() { var d = jget(KP, {}); if (!d || typeof d !== 'object') d = {}; if (!Array.isArray(d.plans)) d.plans = []; if (!Array.isArray(d.runs)) d.runs = []; return d; }
  function save(d) { return jset(KP, d); }
  function normItem(it) {
    var time = it.mode === 'time';
    return { key: String(it.key || ''), name: String(it.name || 'Exercício'), gname: String(it.gname || ''), cue: String(it.cue || ''), mode: time ? 'time' : 'reps',
      sets: clamp(it.sets, 1, 10, 3), reps: clamp(it.reps, 1, 100, 10), seconds: clamp(it.seconds, 5, 600, 30), rest: clamp(it.rest, 0, 300, time ? 20 : 30) };
  }
  function savePlan(draft) {
    var name = String(draft.name || '').trim().slice(0, 40);
    if (!name) return { ok: false, error: 'Dê um nome ao plano.' };
    if (!draft.items || !draft.items.length) return { ok: false, error: 'Adicione pelo menos um exercício.' };
    var d = load(), now = Date.now(), items = draft.items.map(normItem), id = draft.id || uid('plan'), i = d.plans.findIndex(function (p) { return p.id === id; });
    var plan = { id: id, name: name, items: items, createdAt: i >= 0 ? d.plans[i].createdAt : now, updatedAt: now };
    if (i >= 0) d.plans[i] = plan; else d.plans.unshift(plan);
    save(d); return { ok: true, plan: plan };
  }
  function deletePlan(id) { var d = load(), n = d.plans.length; d.plans = d.plans.filter(function (p) { return p.id !== id; }); save(d); return d.plans.length < n; }
  function move(arr, i, dir) { var j = i + dir; if (j < 0 || j >= arr.length) return arr; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; return arr; }
  function steps(plan) {
    var out = [];
    plan.items.forEach(function (it, i) {
      for (var s = 1; s <= it.sets; s++) {
        out.push({ t: 'work', i: i, s: s, ms: it.mode === 'time' ? it.seconds * 1000 : 0 });
        var last = i === plan.items.length - 1 && s === it.sets;
        if (!last && it.rest > 0) out.push({ t: 'rest', i: i, s: s, ms: it.rest * 1000 });
      }
    });
    return out;
  }
  function estMinutes(plan) { var ms = steps(plan).reduce(function (t, s) { return t + (s.ms || (s.t === 'work' ? 40000 : 0)); }, 0); return Math.max(1, Math.round(ms / 60000)); }

  /* ---------- cronômetro da execução (puro) ---------- */
  function Runner(plan, now) {
    var r = { id: uid('run'), plan: plan, steps: steps(plan), idx: 0, paused: false, done: false, activeMs: 0, last: now, startedAt: now };
    r.left = r.steps[0].ms;
    function advance() { if (r.idx >= r.steps.length - 1) { r.done = true; r.left = 0; return; } r.idx++; r.left = r.steps[r.idx].ms; }
    r.tick = function (n) { var d = Math.max(0, n - r.last); r.last = n; if (r.paused || r.done) return; r.activeMs += d; var s = r.steps[r.idx]; if (s.ms > 0) { r.left -= d; if (r.left <= 0) advance(); } };
    r.skip = function (n) { r.tick(n); if (!r.done) advance(); };
    r.pause = function (n) { r.tick(n); r.paused = true; };
    r.resume = function (n) { r.last = n; r.paused = false; };
    r.restart = function (n) { r.idx = 0; r.left = r.steps[0].ms; r.paused = false; r.done = false; r.activeMs = 0; r.last = n; r.startedAt = n; r.id = uid('run'); };
    r.progress = function () { return Math.round((r.done ? r.steps.length : r.idx) / r.steps.length * 100); };
    r.current = function () { return r.steps[r.idx]; };
    r.nextWork = function () { for (var k = r.idx + 1; k < r.steps.length; k++) if (r.steps[k].t === 'work') return r.steps[k]; return null; };
    return r;
  }

  /* ---------- registro: XP e histórico (mesma regra do condicionamento do app) ---------- */
  function readProgress() { var p = jget(K_PROG, {}); if (!p || typeof p !== 'object' || Array.isArray(p)) p = {}; p.history = Array.isArray(p.history) ? p.history : []; return p; }
  function recordRun(plan, r, now) {
    var d = load();
    if (d.runs.some(function (x) { return x.runId === r.id && x.completed; })) return null;   // nunca registra duas vezes
    var p = readProgress(), date = iso(now);
    var plannedSec = r.steps.reduce(function (t, s) { if (s.ms > 0) return t + s.ms / 1000; var it = plan.items[s.i]; return t + (s.t === 'work' ? (it && it.reps ? it.reps : 10) * 2.5 : 0); }, 0);
    var G = (typeof window !== 'undefined' && window.BHGuard) ? window.BHGuard : null;
    var g = G ? G.evaluate({ type: 'condicionamento', name: 'Plano: ' + plan.name, minutes: Math.round(r.activeMs / 60000), rounds: 0, durationSeconds: r.activeMs / 1000, plannedSeconds: plannedSec }, p, now) : { ok: true, minutes: Math.max(1, Math.round(r.activeMs / 60000)), xp: Math.max(20, Math.round(r.activeMs / 60000) * 4), noStreak: false };
    if (!g.ok) {
      d.runs.unshift({ runId: r.id, planId: plan.id, planName: plan.name, date: date, minutes: Math.round(r.activeMs / 60000), xp: 0, completed: false, rejected: g.reason, endedAt: now }); d.runs = d.runs.slice(0, 200); save(d);
      return { rejected: true, reason: g.reason, message: G ? G.message(g.reason) : g.reason };
    }
    if (g.capped && G) G.notify('capped');
    var minutes = g.minutes, xp = g.xp;
    var entry = { id: 'act-' + uid('p'), date: date, at: now, minutes: minutes, rounds: 0, xp: xp, type: 'condicionamento', name: 'Plano: ' + plan.name, durationSeconds: Math.round(r.activeMs / 1000), planId: plan.id, planRunId: r.id,
      plannedExercises: plan.items.map(function (it) { return { exercise: it.name, group: it.gname, sets: it.sets, reps: it.mode === 'reps' ? it.reps : null, secondsPerSet: it.mode === 'time' ? it.seconds : null }; }) };
    var yesterday = iso(now - 86400000), streak = g.noStreak ? Math.max(1, Number(p.streak) || 0) : p.lastSession === yesterday ? (Number(p.streak) || 0) + 1 : p.lastSession === date ? Number(p.streak) || 0 : 1;
    var sessions = (Number(p.sessions) || 0) + 1, ach = new Set(Array.isArray(p.achievements) ? p.achievements : []);
    if (sessions >= 1) ach.add('primeiro-treino'); if (sessions >= 10) ach.add('dez-treinos'); if (sessions >= 20) ach.add('vinte-treinos');
    p.history = [entry].concat(p.history).slice(0, 60); p.xp = (Number(p.xp) || 0) + xp; p.sessions = sessions; p.minutes = (Number(p.minutes) || 0) + minutes; p.streak = streak; p.lastSession = date; p.dailyXp = { date: date, xp: g.ledger != null ? g.ledger : xp }; p.achievements = Array.from(ach);
    jset(K_PROG, p);
    d.runs.unshift({ runId: r.id, planId: plan.id, planName: plan.name, date: date, minutes: minutes, xp: xp, completed: true, endedAt: now }); d.runs = d.runs.slice(0, 200); save(d);
    return entry;
  }
  function recordInterrupted(plan, r, now) {
    var d = load(); if (d.runs.some(function (x) { return x.runId === r.id; })) return;
    d.runs.unshift({ runId: r.id, planId: plan.id, planName: plan.name, date: iso(now), minutes: Math.round(r.activeMs / 60000), xp: 0, completed: false, endedAt: now }); d.runs = d.runs.slice(0, 200); save(d);
  }
  function flat(cat) {
    var out = [];
    cat.groups.forEach(function (g) {
      g.items.forEach(function (it) {
        if (it.variants) Object.keys(it.variants).forEach(function (k) { var m = it.variants[k]; out.push({ key: g.id + ':' + it.id + ':' + k, gid: g.id, gname: g.label, name: m.name, cue: m.cue || it.cue || '', level: it.level || m.level || '', timed: false }); });
        else out.push({ key: g.id + ':' + it.id, gid: g.id, gname: g.label, name: it.name, cue: it.cue || '', level: it.level || '', timed: g.id === 'cardio' || /^prancha/i.test(it.name || '') });
      });
    });
    return out;
  }
  if (typeof module !== 'undefined') module.exports = { load: load, save: save, savePlan: savePlan, deletePlan: deletePlan, move: move, steps: steps, estMinutes: estMinutes, Runner: Runner, recordRun: recordRun, recordInterrupted: recordInterrupted, flat: flat, normItem: normItem };
  if (typeof document === 'undefined') return;

  /* ---------- interface ---------- */
  var tab = 'criar', draft = null, pick = { open: false, q: '', g: 'all' }, CAT = null, run = null, tm = null, summary = null;
  var CARD = 'border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:16px;padding:14px';
  var MUT = 'font-size:12px;color:hsl(var(--muted-foreground));margin:0';
  var INP = 'padding:9px;border-radius:10px;border:1px solid hsl(var(--border));background:hsl(var(--background));color:hsl(var(--foreground));font-size:14px;width:100%;box-sizing:border-box';
  var st = document.createElement('style');
  st.textContent = '[data-bh-ptab]:not([data-bh-ptab="sug"]) [data-testid="page-weekly-plans"]>*:not(#bh-construtor){display:none!important}';
  (document.head || document.documentElement).appendChild(st);
  function btn(a, t, pri, extra) { return '<button ' + a + ' style="border-radius:12px;padding:11px 14px;font-weight:700;font-size:13px;min-height:42px;cursor:pointer;' + (pri ? 'background:hsl(var(--primary));color:hsl(var(--primary-foreground));border:0' : 'background:hsl(var(--muted));color:hsl(var(--foreground));border:1px solid hsl(var(--border))') + (extra || '') + '">' + t + '</button>'; }
  function fetchCat() { if (CAT !== null) return; CAT = -1; fetch('/boxing-home-catalog.json').then(function (r) { return r.json(); }).then(function (c) { CAT = flat(c); rerender(); }).catch(function () { CAT = []; rerender(); }); }
  function tabs() {
    return '<div style="display:flex;gap:8px;overflow-x:auto">' + [['criar', 'Criar novo plano'], ['meus', 'Meus planos'], ['hist', 'Histórico de execução'], ['sug', 'Sugestões (opcional)']].map(function (t) {
      return '<button data-bh-tab="' + t[0] + '" style="flex:none;padding:10px 14px;border-radius:999px;font-weight:700;font-size:13px;cursor:pointer;border:1px solid hsl(var(--border));' + (tab === t[0] ? 'background:hsl(var(--primary));color:hsl(var(--primary-foreground))' : 'background:hsl(var(--card));color:hsl(var(--foreground))') + '">' + t[1] + '</button>'; }).join('') + '</div>';
  }
  function itemRow(it, i, n) {
    var num = function (f, v, mn, mx) { return '<input data-bh-i="' + i + '" data-bh-f="' + f + '" type="number" inputmode="numeric" min="' + mn + '" max="' + mx + '" value="' + v + '" style="' + INP + '">'; };
    var lab = function (t, h) { return '<label style="display:grid;gap:3px;font-size:11px;color:hsl(var(--muted-foreground))">' + t + h + '</label>'; };
    return '<div style="' + CARD + ';display:grid;gap:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><strong style="font-size:14px">' + (i + 1) + '. ' + esc(it.name) + '</strong><p style="' + MUT + '">' + esc(it.gname) + '</p></div>' +
      '<div style="display:flex;gap:4px;flex:none">' + btn('data-bh-up="' + i + '"' + (i === 0 ? ' disabled' : ''), '↑', 0, ';min-height:36px;padding:6px 10px') + btn('data-bh-down="' + i + '"' + (i === n - 1 ? ' disabled' : ''), '↓', 0, ';min-height:36px;padding:6px 10px') + btn('data-bh-del="' + i + '"', '✕', 0, ';min-height:36px;padding:6px 10px') + '</div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">' + lab('Séries', num('sets', it.sets, 1, 10)) +
      lab('Medida', '<select data-bh-i="' + i + '" data-bh-f="mode" style="' + INP + '"><option value="reps"' + (it.mode === 'reps' ? ' selected' : '') + '>Repetições</option><option value="time"' + (it.mode === 'time' ? ' selected' : '') + '>Tempo</option></select>') +
      (it.mode === 'time' ? lab('Segundos', num('seconds', it.seconds, 5, 600)) : lab('Repetições', num('reps', it.reps, 1, 100))) + lab('Descanso (s)', num('rest', it.rest, 0, 300)) + '</div></div>';
  }
  function picker() {
    if (CAT === null || CAT === -1) { fetchCat(); return '<div style="' + CARD + '"><p style="' + MUT + '">Carregando o catálogo…</p></div>'; }
    var groups = []; CAT.forEach(function (c) { if (groups.indexOf(c.gname) < 0) groups.push(c.gname); });
    var q = pick.q.toLowerCase(), list = CAT.filter(function (c) { return (pick.g === 'all' || c.gname === pick.g) && (!q || c.name.toLowerCase().indexOf(q) >= 0); }).slice(0, 60);
    return '<div style="' + CARD + ';display:grid;gap:8px"><strong>Catálogo de exercícios (' + CAT.length + ')</strong>' +
      '<input data-bh-q placeholder="Buscar exercício" value="' + esc(pick.q) + '" style="' + INP + '">' +
      '<div style="display:flex;gap:6px;overflow-x:auto">' + ['all'].concat(groups).map(function (g) { return '<button data-bh-g="' + esc(g) + '" style="flex:none;padding:7px 12px;border-radius:99px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid hsl(var(--border));' + (pick.g === g ? 'background:hsl(var(--primary));color:hsl(var(--primary-foreground))' : 'background:hsl(var(--muted));color:hsl(var(--foreground))') + '">' + (g === 'all' ? 'Todos' : esc(g)) + '</button>'; }).join('') + '</div>' +
      '<div style="display:grid;gap:6px;max-height:320px;overflow:auto">' + (list.map(function (c) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid hsl(var(--border))"><div><div style="font-size:14px;font-weight:600">' + esc(c.name) + '</div><div style="' + MUT + '">' + esc(c.gname) + (c.level ? ' · ' + esc(c.level) : '') + '</div></div>' + btn('data-bh-add="' + esc(c.key) + '"', 'Adicionar', 1, ';min-height:36px;padding:6px 12px') + '</div>'; }).join('') || '<p style="' + MUT + '">Nenhum exercício encontrado.</p>') + '</div>' + btn('data-bh-closepick', 'Fechar catálogo') + '</div>';
  }
  function viewCriar() {
    if (!draft) draft = { name: '', items: [] };
    var plan = { items: draft.items.map(normItem) };
    return '<div style="display:grid;gap:10px"><div style="' + CARD + ';display:grid;gap:8px"><strong>' + (draft.id ? 'Editar plano' : 'Criar novo plano') + '</strong>' +
      '<input data-bh-name value="' + esc(draft.name) + '" maxlength="40" placeholder="Nome do plano (ex.: Pernas e fôlego)" style="' + INP + '"></div>' +
      (draft.items.length ? draft.items.map(function (it, i) { return itemRow(normItem(it), i, draft.items.length); }).join('') : '<div style="' + CARD + '"><p style="' + MUT + '">Seu plano ainda não tem exercícios. Toque em “Adicionar exercício” e escolha no catálogo de condicionamento.</p></div>') +
      (pick.open ? picker() : btn('data-bh-openpick', '+ Adicionar exercício', 1)) +
      (draft.items.length ? '<p style="' + MUT + '">' + draft.items.length + ' exercício(s) · tempo estimado: ' + estMinutes(plan) + ' min</p>' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' + btn('data-bh-saveplan', 'Salvar plano', 1) + btn('data-bh-cancel', 'Limpar') + '</div></div>';
  }
  function viewMeus() {
    var d = load();
    if (!d.plans.length) return '<div style="' + CARD + '"><p style="' + MUT + '">Você ainda não criou nenhum plano. Use “Criar novo plano” para montar o seu treino com os exercícios do catálogo.</p></div>';
    return '<div style="display:grid;gap:10px">' + d.plans.map(function (p) {
      return '<div style="' + CARD + ';display:grid;gap:6px"><strong style="font-size:16px">' + esc(p.name) + '</strong><p style="' + MUT + '">' + p.items.length + ' exercícios · ~' + estMinutes(p) + ' min · ' + p.items.map(function (i) { return esc(i.name); }).slice(0, 4).join(', ') + (p.items.length > 4 ? '…' : '') + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + btn('data-bh-run="' + p.id + '"', 'Iniciar', 1) + btn('data-bh-edit="' + p.id + '"', 'Editar') + btn('data-bh-delplan="' + p.id + '"', 'Excluir') + '</div></div>'; }).join('') + '</div>';
  }
  function viewHist() {
    var d = load();
    if (!d.runs.length) return '<div style="' + CARD + '"><p style="' + MUT + '">Nenhum treino de plano executado ainda.</p></div>';
    return '<div style="' + CARD + '">' + d.runs.slice(0, 30).map(function (r) { return '<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid hsl(var(--border));font-size:13px"><div><strong>' + esc(r.planName) + '</strong><div style="' + MUT + '">' + r.date.slice(8, 10) + '/' + r.date.slice(5, 7) + ' · ' + r.minutes + ' min · ' + (r.completed ? 'Concluído' : 'Interrompido (sem XP)') + '</div></div><b style="white-space:nowrap">' + (r.completed ? '+' + r.xp + ' XP' : '—') + '</b></div>'; }).join('') + '</div>';
  }
  function render(box) {
    box.innerHTML = '<div style="display:grid;gap:12px"><div><span style="font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:hsl(var(--primary));font-weight:700">PLANOS</span>' +
      '<h1 class="font-display" style="margin:8px 0 6px;font-size:clamp(40px,11vw,64px);line-height:.92;font-weight:900;text-transform:uppercase;color:hsl(var(--foreground))">MONTE SEU<br><span style="color:hsl(var(--primary))">TREINO.</span></h1>' +
      '<p style="' + MUT + '">Escolha os exercícios do catálogo, defina séries, repetições, tempo e descanso, salve e treine.</p></div>' + tabs() +
      (tab === 'criar' ? viewCriar() : tab === 'meus' ? viewMeus() : tab === 'hist' ? viewHist() : '<p style="' + MUT + '">As sugestões e a programação semanal original ficam logo abaixo. Elas são opcionais.</p>') + '</div>';
  }
  function rerender() { var b = document.getElementById('bh-construtor'); if (b) { var ae = document.activeElement, q = ae && ae.hasAttribute && ae.hasAttribute('data-bh-q'); render(b); if (q) { var n = b.querySelector('[data-bh-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } } }
  function mount() {
    var box = document.getElementById('bh-construtor');
    if (location.pathname !== '/plans') { if (box) box.remove(); document.documentElement.removeAttribute('data-bh-ptab'); return; }
    var root = document.querySelector('[data-testid="page-weekly-plans"]'); if (!root) return;
    document.documentElement.setAttribute('data-bh-ptab', tab);
    if (box && root.firstChild !== box) root.insertBefore(box, root.firstChild);
    if (!box) { box = document.createElement('section'); box.id = 'bh-construtor'; box.style.cssText = 'margin:0 0 28px'; root.insertBefore(box, root.firstChild); render(box); }
  }

  /* ---------- execução do plano ---------- */
  function fmt(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
  function startRun(id) {
    var plan = load().plans.filter(function (p) { return p.id === id; })[0]; if (!plan || !plan.items.length) return;
    run = Runner(plan, Date.now()); summary = null; draw(); clearInterval(tm);
    tm = setInterval(function () { if (!run) return; var before = run.idx, wasDone = run.done; run.tick(Date.now()); if (run.idx !== before) vib(120); if (run.done && !wasDone) finishAuto(); draw(); }, 250);
  }
  function finishAuto() { if (!run || summary) return; var e = recordRun(run.plan, run, Date.now()); summary = e && e.rejected ? { xp: 0, minutes: 0, rejected: true, message: e.message } : e ? { xp: e.xp, minutes: e.minutes } : { xp: 0, minutes: 0, dup: true }; vib([200, 100, 200]); }
  function closeRun() { clearInterval(tm); tm = null; run = null; summary = null; var o = document.getElementById('bh-run'); if (o) o.remove(); rerender(); }
  function draw() {
    var o = document.getElementById('bh-run');
    if (!run) { if (o) o.remove(); return; }
    if (!o) { o = document.createElement('div'); o.id = 'bh-run'; o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:hsl(var(--background));color:hsl(var(--foreground));overflow:auto;padding:max(16px,var(--safe-area-inset-top,env(safe-area-inset-top,0px))) 16px max(24px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))'; document.body.appendChild(o); }
    var r = run, s = r.current(), it = r.plan.items[s.i], nx = r.nextWork(), nxIt = nx ? r.plan.items[nx.i] : null;
    var bar = '<div style="height:8px;border-radius:99px;background:hsl(var(--muted));overflow:hidden;margin:8px 0"><div style="height:100%;width:' + r.progress() + '%;background:hsl(var(--primary))"></div></div>';
    if (r.done) {
      o.innerHTML = '<div style="display:grid;gap:14px;max-width:560px;margin:8vh auto 0;text-align:center"><h1 class="font-display" style="font-size:52px;line-height:.95;font-weight:900;text-transform:uppercase;margin:0">TREINO<br><span style="color:hsl(var(--primary))">CONCLUÍDO.</span></h1><p style="' + MUT + '">' + esc(r.plan.name) + ' · ' + (summary ? summary.minutes : 0) + ' min</p><div style="font-size:34px;font-weight:900">' + (summary && summary.rejected ? 'Sem XP' : summary && !summary.dup ? '+' + summary.xp + ' XP' : 'Já registrado') + '</div><p style="' + MUT + '">' + (summary && summary.rejected ? esc(summary.message) : 'Atividade salva no histórico e na evolução.') + '</p>' + btn('data-bh-close', 'Fechar', 1) + '</div>';
      return;
    }
    var timed = s.ms > 0, rest = s.t === 'rest';
    o.innerHTML = '<div style="display:grid;gap:12px;max-width:560px;margin:0 auto"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:hsl(var(--primary));font-weight:700">' + esc(r.plan.name) + '</span><span style="' + MUT + '">' + r.progress() + '%</span></div>' + bar +
      '<div style="' + CARD + ';text-align:center;display:grid;gap:8px"><div style="' + MUT + '">' + (rest ? 'DESCANSO' : 'EXERCÍCIO ' + (s.i + 1) + ' DE ' + r.plan.items.length) + '</div>' +
      '<h2 class="font-display" style="margin:0;font-size:34px;line-height:1;text-transform:uppercase">' + esc(rest ? 'Respire e recupere' : it.name) + '</h2>' +
      '<div style="font-size:64px;font-weight:900;line-height:1">' + (timed ? fmt(r.left) : (rest ? '' : it.reps + '×')) + '</div>' +
      '<div style="' + MUT + '">Série ' + s.s + ' de ' + it.sets + (rest ? '' : timed ? ' · ' + it.seconds + ' s' : ' · ' + it.reps + ' repetições') + '</div>' +
      (rest ? '' : '<p style="font-size:13px;color:hsl(var(--muted-foreground));margin:4px 0 0">' + esc(it.cue || 'Execute com controle, respirando de forma regular.') + '</p>') + '</div>' +
      '<div style="' + CARD + '"><span style="' + MUT + '">Próximo: </span><strong>' + (nxIt ? esc(nxIt.name) + (nx.i === s.i ? ' (série ' + nx.s + ')' : '') : 'último exercício') + '</strong></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + (timed || rest ? '' : btn('data-bh-done', 'Concluir série', 1, ';grid-column:1/3')) + btn('data-bh-pause', r.paused ? 'Retomar' : 'Pausar', r.paused) + btn('data-bh-skip', 'Avançar') + btn('data-bh-restart', 'Reiniciar') + btn('data-bh-finish', 'Finalizar') + '</div></div>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var a;
    if ((a = t.closest('[data-bh-tab]'))) { tab = a.getAttribute('data-bh-tab'); document.documentElement.setAttribute('data-bh-ptab', tab); rerender(); return; }
    if (t.closest('[data-bh-openpick]')) { pick.open = true; fetchCat(); rerender(); return; }
    if (t.closest('[data-bh-closepick]')) { pick.open = false; rerender(); return; }
    if ((a = t.closest('[data-bh-g]'))) { pick.g = a.getAttribute('data-bh-g'); rerender(); return; }
    if ((a = t.closest('[data-bh-add]'))) { var c = (CAT || []).filter(function (x) { return x.key === a.getAttribute('data-bh-add'); })[0]; if (c) { if (!draft) draft = { name: '', items: [] }; draft.items.push(normItem({ key: c.key, name: c.name, gname: c.gname, cue: c.cue, mode: c.timed ? 'time' : 'reps' })); } rerender(); return; }
    if ((a = t.closest('[data-bh-up]'))) { move(draft.items, +a.getAttribute('data-bh-up'), -1); rerender(); return; }
    if ((a = t.closest('[data-bh-down]'))) { move(draft.items, +a.getAttribute('data-bh-down'), 1); rerender(); return; }
    if ((a = t.closest('[data-bh-del]'))) { draft.items.splice(+a.getAttribute('data-bh-del'), 1); rerender(); return; }
    if (t.closest('[data-bh-saveplan]')) { var res = savePlan(draft); if (!res.ok) { window.alert(res.error); return; } draft = null; pick.open = false; tab = 'meus'; rerender(); window.alert('Plano salvo.'); return; }
    if (t.closest('[data-bh-cancel]')) { draft = null; pick.open = false; rerender(); return; }
    if ((a = t.closest('[data-bh-edit]'))) { var p = load().plans.filter(function (x) { return x.id === a.getAttribute('data-bh-edit'); })[0]; if (p) { draft = JSON.parse(JSON.stringify(p)); tab = 'criar'; pick.open = false; rerender(); } return; }
    if ((a = t.closest('[data-bh-delplan]'))) { if (window.confirm('Excluir este plano? Esta ação não pode ser desfeita.')) { deletePlan(a.getAttribute('data-bh-delplan')); rerender(); } return; }
    if ((a = t.closest('[data-bh-run]'))) { startRun(a.getAttribute('data-bh-run')); return; }
    if (!run) return;
    var now = Date.now();
    if (t.closest('[data-bh-pause]')) { if (run.paused) run.resume(now); else run.pause(now); draw(); return; }
    if (t.closest('[data-bh-skip]') || t.closest('[data-bh-done]')) { var wasDone = run.done; run.skip(now); if (run.done && !wasDone) finishAuto(); vib(80); draw(); return; }
    if (t.closest('[data-bh-restart]')) { if (window.confirm('Reiniciar o treino do começo? O tempo desta tentativa será zerado.')) { run.restart(now); summary = null; draw(); } return; }
    if (t.closest('[data-bh-finish]')) { if (window.confirm('Finalizar agora? O treino ainda não foi concluído e NÃO será registrado nem dará XP.')) { recordInterrupted(run.plan, run, now); closeRun(); } return; }
    if (t.closest('[data-bh-close]')) { closeRun(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.getAttribute) return;
    if (t.hasAttribute('data-bh-name') && draft) draft.name = t.value;
    if (t.hasAttribute('data-bh-q')) { pick.q = t.value; rerender(); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.getAttribute || !draft) return; var f = t.getAttribute('data-bh-f'), i = t.getAttribute('data-bh-i'); if (f == null || i == null) return;
    var it = draft.items[+i]; if (!it) return; it[f] = t.value; draft.items[+i] = normItem(it); rerender();
  });
  setInterval(function () { try { mount(); } catch (e) {} }, 500);
})();
