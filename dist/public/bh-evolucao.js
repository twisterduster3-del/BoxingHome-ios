/* Boxing Home — registro de sessões combinadas, bônus de XP e Evolução do atleta. Criado por Duarte. */
(function () {
  'use strict';
  var K_PROG = 'boxing-home:progress', K_LOG = 'boxing-home:athlete-log', K_SES = 'boxing-home:session-log', K_BON = 'boxing-home:bonus-granted';
  var BONUS = 50, LOG_MAX = 3000;

  function jget(k, def) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? def : v; } catch (e) { return def; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function readProgress() {
    var p = jget(K_PROG, null);
    if (!p || typeof p !== 'object' || Array.isArray(p)) p = {};
    p.history = Array.isArray(p.history) ? p.history.filter(function (e) { return e && typeof e === 'object'; }) : [];
    return p;
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function weekStart(s) {
    var d = new Date(s + 'T12:00:00'), day = d.getDay(), diff = day === 0 ? -6 : 1 - day, m = new Date(d);
    m.setDate(d.getDate() + diff); return m.toISOString().slice(0, 10);
  }
  function addDays(s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function sum(a, k) { return a.reduce(function (t, e) { return t + (Number(e[k]) || 0); }, 0); }
  function keyOf(e) { return [e.date, e.type || 'boxe', e.name || '', e.minutes || 0, e.rounds || 0, e.xp || 0, e.combinedSessionId || ''].join('|'); }
  function validDate(e) { return typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date); }

  var CONQ = [{id:"cinco-treinos",icon:"🎽",name:"5 treinos",description:"Complete 5 sessões no total.",test:function(c){return c.sessions>=5}},{id:"trinta-treinos",icon:"🏅",name:"30 treinos",description:"Complete 30 sessões no total.",test:function(c){return c.sessions>=30}},{id:"quarenta-treinos",icon:"🎖️",name:"40 treinos",description:"Complete 40 sessões no total.",test:function(c){return c.sessions>=40}},{id:"cinquenta-treinos",icon:"🥉",name:"50 treinos",description:"Complete 50 sessões no total.",test:function(c){return c.sessions>=50}},{id:"setenta-e-cinco-treinos",icon:"🥈",name:"75 treinos",description:"Complete 75 sessões no total.",test:function(c){return c.sessions>=75}},{id:"cem-treinos",icon:"💯",name:"100 treinos",description:"Complete 100 sessões no total.",test:function(c){return c.sessions>=100}},{id:"duzentos-treinos",icon:"👑",name:"200 treinos",description:"Complete 200 sessões no total.",test:function(c){return c.sessions>=200}},{id:"minutos-250",icon:"⏳",name:"250 minutos",description:"Acumule 250 minutos de treino.",test:function(c){return c.minutes>=250}},{id:"minutos-500",icon:"⌛",name:"500 minutos",description:"Acumule 500 minutos de treino.",test:function(c){return c.minutes>=500}},{id:"minutos-1000",icon:"🕰️",name:"1000 minutos",description:"Acumule 1000 minutos de treino.",test:function(c){return c.minutes>=1000}},{id:"minutos-2500",icon:"⏲️",name:"2500 minutos",description:"Acumule 2500 minutos de treino.",test:function(c){return c.minutes>=2500}},{id:"minutos-5000",icon:"🛡️",name:"5000 minutos",description:"Acumule 5000 minutos de treino.",test:function(c){return c.minutes>=5000}},{id:"xp-2500",icon:"🚀",name:"2500 XP",description:"Acumule 2500 XP.",test:function(c){return c.xp>=2500}},{id:"xp-5000",icon:"💎",name:"5000 XP",description:"Acumule 5000 XP.",test:function(c){return c.xp>=5000}},{id:"xp-10000",icon:"🏵️",name:"10000 XP",description:"Acumule 10000 XP.",test:function(c){return c.xp>=10000}},{id:"xp-25000",icon:"🌠",name:"25000 XP",description:"Acumule 25000 XP.",test:function(c){return c.xp>=25000}},{id:"dias-5",icon:"🗓️",name:"5 dias",description:"Mantenha uma sequência de 5 dias.",test:function(c){return c.streak>=5}},{id:"dias-10",icon:"📆",name:"10 dias",description:"Mantenha uma sequência de 10 dias.",test:function(c){return c.streak>=10}},{id:"dias-21",icon:"🌙",name:"21 dias",description:"Mantenha uma sequência de 21 dias.",test:function(c){return c.streak>=21}},{id:"dias-30",icon:"🔆",name:"30 dias",description:"Mantenha uma sequência de 30 dias.",test:function(c){return c.streak>=30}},{id:"rounds-25",icon:"🔔",name:"25 rounds",description:"Acumule 25 rounds em todos os treinos.",test:function(c){return c.rounds>=25}},{id:"rounds-100",icon:"🥁",name:"100 rounds",description:"Acumule 100 rounds em todos os treinos.",test:function(c){return c.rounds>=100}},{id:"rounds-250",icon:"📣",name:"250 rounds",description:"Acumule 250 rounds em todos os treinos.",test:function(c){return c.rounds>=250}},{id:"rounds-500",icon:"🏟️",name:"500 rounds",description:"Acumule 500 rounds em todos os treinos.",test:function(c){return c.rounds>=500}},{id:"primeiro-condicionamento",icon:"🏋️",name:"Primeiro condicionamento",description:"Conclua 1 treino de condicionamento ou força.",test:function(c){return c.cond>=1}},{id:"condicionamento-5",icon:"💦",name:"5 condicionamentos",description:"Conclua 5 treinos de condicionamento ou força.",test:function(c){return c.cond>=5}},{id:"condicionamento-20",icon:"🔩",name:"20 condicionamentos",description:"Conclua 20 treinos de condicionamento ou força.",test:function(c){return c.cond>=20}},{id:"primeiro-boxe",icon:"🥋",name:"Primeiro boxe",description:"Conclua 1 treino de boxe.",test:function(c){return c.boxe>=1}},{id:"boxe-10",icon:"🤛",name:"10 treinos de boxe",description:"Conclua 10 treinos de boxe.",test:function(c){return c.boxe>=10}},{id:"boxe-25",icon:"🧤",name:"25 treinos de boxe",description:"Conclua 25 treinos de boxe.",test:function(c){return c.boxe>=25}},{id:"sessao-combinada",icon:"🤝",name:"Sessão combinada",description:"Conclua 1 sessão combinada (condicionamento e boxe).",test:function(c){return c.combined>=1}},{id:"combinadas-5",icon:"🧩",name:"5 sessões combinadas",description:"Conclua 5 sessãoes combinadas (condicionamento e boxe).",test:function(c){return c.combined>=5}},{id:"primeiro-plano",icon:"📋",name:"Primeiro plano",description:"Conclua 1 treino de um plano que você montou.",test:function(c){return c.plans>=1}},{id:"planos-5",icon:"🗂️",name:"5 planos concluídos",description:"Conclua 5 treinos de um plano que você montou.",test:function(c){return c.plans>=5}},{id:"semana-3-dias",icon:"📅",name:"3 dias na semana",description:"Treine em 3 dias diferentes na mesma semana.",test:function(c){return c.weekDays>=3}},{id:"semana-5-dias",icon:"🗒️",name:"5 dias na semana",description:"Treine em 5 dias diferentes na mesma semana.",test:function(c){return c.weekDays>=5}},{id:"sessao-30-min",icon:"🧗",name:"Sessão de 30 minutos",description:"Faça uma única sessão de 30 minutos ou mais.",test:function(c){return c.longest>=30}},{id:"sessao-60-min",icon:"🏔️",name:"Sessão de 60 minutos",description:"Faça uma única sessão de 60 minutos ou mais.",test:function(c){return c.longest>=60}}];
  function conqCtx(p, log, slog) {
    var all = (log || []).filter(function (x) { return x && x.type !== 'bonus-combinada'; });
    var hist = (p.history || []).filter(function (x) { return x && x.type !== 'bonus-combinada'; });
    var cnt = function (types) { return Math.max(all.filter(function (x) { return types.indexOf(x.type) >= 0; }).length, hist.filter(function (x) { return types.indexOf(x.type) >= 0; }).length); };
    var wk = {}, longest = 0;
    all.concat(hist).forEach(function (x) { longest = Math.max(longest, Number(x.minutes) || 0); if (validDate(x)) { var w = weekStart(x.date); (wk[w] = wk[w] || {})[x.date] = 1; } });
    var weekDays = 0; Object.keys(wk).forEach(function (w) { weekDays = Math.max(weekDays, Object.keys(wk[w]).length); });
    var named = function (list) { return list.filter(function (x) { return /^Plano: /.test(x.name || ''); }).length; };
    var runs = jget('boxing-home:exercise-plans', {}); runs = (runs && Array.isArray(runs.runs)) ? runs.runs.filter(function (r) { return r && r.completed; }).length : 0;
    var comb = Math.max((slog || []).filter(function (s) { return s && s.bonus; }).length, (p.history || []).filter(function (x) { return x && x.type === 'bonus-combinada'; }).length);
    return { sessions: Number(p.sessions) || 0, minutes: Number(p.minutes) || 0, xp: Number(p.xp) || 0, rounds: Number(p.rounds) || 0, streak: Number(p.streak) || 0, boxe: cnt(['boxe']), cond: cnt(['condicionamento', 'forca']), combined: comb, plans: Math.max(named(all), named(hist), runs), weekDays: weekDays, longest: longest };
  }
  function evaluate(p, log, slog) { var c = conqCtx(p, log, slog); return CONQ.filter(function (d) { return d.test(c); }).map(function (d) { return d.id; }); }
  function merge(list, pl) {
    var p = { history: [] }; for (var k in pl) p[k] = pl[k]; p.history = Array.isArray(p.history) ? p.history : [];
    var log = jget(K_LOG, []), slog = jget(K_SES, []), ids = evaluate(p, Array.isArray(log) ? log : [], Array.isArray(slog) ? slog : []), out = [], seen = {};
    (Array.isArray(list) ? list : []).concat(ids).forEach(function (i) { if (!seen[i]) { seen[i] = 1; out.push(i); } });
    return out;
  }
  function conqName(id) { var r = CONQ.filter(function (d) { return d.id === id; })[0]; return r ? r.name : id; }

  /* ---- anti-abuso: regras para só dar XP a treino de verdade ---- */
  var GUARD = { MIN_SEC: 90, MAX_MIN: 120, DAILY_XP: 2000, GAP_MS: 60000, COMPLETE: 0.35, MIN_XP: 20, MAX_BONUS_DAY: 3, STREAK_GAP_MS: 6 * 3600 * 1000 };
  var GMSG = {
    short: 'Treino curto demais para contar: o mínimo é 90 segundos de treino de verdade.',
    incomplete: 'Treino incompleto: faça pelo menos 35% do tempo planejado para ganhar XP.',
    duplicate: 'Esse treino já foi registrado agora há pouco.',
    clock: 'O relógio do aparelho voltou no tempo. Ajuste a data e a hora para registrar treinos.',
    capped: 'Limite diário de XP atingido (2000 XP). Descanse: hoje já rendeu o máximo e o treino extra não conta.',
    practice: 'Você já marcou essa prática hoje. Volte amanhã: são 5 dias de prática por pilar.',
    promote: 'Para subir de nível, domine mais pilares: 5 práticas em dias diferentes por pilar (3 pilares para Base, 6 para Prática).'
  };
  function isoMs(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function evaluateGuard(inp, p, now) {
    inp = inp || {}; now = now || Date.now();
    var hist = (p && Array.isArray(p.history)) ? p.history : [], lastAt = 0;
    hist.forEach(function (x) { if (x && Number(x.at) > lastAt) lastAt = Number(x.at); });
    if (lastAt && now < lastAt - 120000) return { ok: false, reason: 'clock' };
    var sec = Number(inp.durationSeconds);
    if (!isFinite(sec) || sec <= 0) sec = (Number(inp.minutes) || 0) * 60;
    sec = Math.min(sec, GUARD.MAX_MIN * 60);
    if (sec < GUARD.MIN_SEC) return { ok: false, reason: 'short' };
    var planned = Number(inp.plannedSeconds) || 0;
    if (planned > 0 && sec < planned * GUARD.COMPLETE) return { ok: false, reason: 'incomplete' };
    var last = hist[0];
    if (last && Number(last.at) && now - Number(last.at) < GUARD.GAP_MS && last.type === inp.type && (last.name || '') === (inp.name || '')) return { ok: false, reason: 'duplicate' };
    var minutes = Math.max(1, Math.round(sec / 60)), rounds = Math.max(0, Math.min(Number(inp.rounds) || 0, Math.floor(sec / 45), 20));
    var xp = Math.max(GUARD.MIN_XP, minutes * 4 + rounds * 10), today0 = isoMs(now), used = 0;
    hist.forEach(function (x) { if (x && x.date === today0) used += Number(x.xp) || 0; });
    var ledger = (p && p.dailyXp && p.dailyXp.date === today0) ? Number(p.dailyXp.xp) || 0 : 0; used = Math.max(used, ledger);
    if (used >= GUARD.DAILY_XP) return { ok: false, reason: 'capped' };
    var capped = false;
    if (used + xp > GUARD.DAILY_XP) { xp = GUARD.DAILY_XP - used; capped = true; }
    var noStreak = lastAt > 0 && isoMs(lastAt) !== today0 && now - lastAt < GUARD.STREAK_GAP_MS;
    return { ok: true, xp: xp, minutes: minutes, rounds: rounds, seconds: Math.round(sec), capped: capped, noStreak: noStreak, at: now, ledger: used + xp };
  }
  var lastNote = '';
  function notifyGuard(reason) {
    var msg = GMSG[reason] || reason; if (typeof document === 'undefined') return;
    var k = reason + ':' + Math.floor(Date.now() / 2000); if (k === lastNote) return; lastNote = k; toast(msg);
  }

  /* Conta as atividades de cada sessão combinada, concede o bônus UMA vez e guarda o registro permanente. */
  function reconcile() {
    var p = readProgress(), changed = false, granted = [], seq = 0;
    p.history.forEach(function (x) { if (!x.id) { x.id = 'act-' + Date.now().toString(36) + '-' + (seq++).toString(36) + Math.random().toString(36).slice(2, 7); changed = true; } });
    var gset = jget(K_BON, []); if (!Array.isArray(gset)) gset = [];
    var group = function (h) { var by = {}; h.forEach(function (e) { if (e.combinedSessionId) (by[e.combinedSessionId] = by[e.combinedSessionId] || []).push(e); }); return by; };
    var by = group(p.history), live = typeof location !== 'undefined' && location.pathname === '/train';
    Object.keys(by).forEach(function (id) {
      var es = by[id], hasC = es.some(function (e) { return e.type === 'condicionamento'; }),
        hasB = es.some(function (e) { return e.type === 'boxe'; }), hasBonus = es.some(function (e) { return e.type === 'bonus-combinada'; });
      if (hasBonus && gset.indexOf(id) < 0) { gset.push(id); changed = true; }
      if (hasC && hasB && !hasBonus && gset.indexOf(id) < 0 && !live && p.history.filter(function (x) { return x.type === 'bonus-combinada' && x.date === today(); }).length < GUARD.MAX_BONUS_DAY) {
        p.history = [{ date: today(), minutes: 0, rounds: 0, xp: BONUS, type: 'bonus-combinada', name: 'Bônus de sessão combinada', combinedSessionId: id }].concat(p.history).slice(0, 60);
        p.xp = (Number(p.xp) || 0) + BONUS; gset.push(id); granted.push(id); changed = true;
      }
    });
    if (changed) { jset(K_PROG, p); jset(K_BON, gset); }

    /* registro das sessões combinadas: quais atividades foram concluídas e o XP de cada uma */
    var slog = jget(K_SES, []), idx = {}; if (!Array.isArray(slog)) slog = [];
    slog.forEach(function (s, i) { idx[s.id] = i; });
    var by2 = group(p.history), sch = false;
    Object.keys(by2).forEach(function (id) {
      var es = by2[id], c = es.filter(function (e) { return e.type === 'condicionamento'; })[0], b = es.filter(function (e) { return e.type === 'boxe'; })[0], n = es.filter(function (e) { return e.type === 'bonus-combinada'; })[0];
      var old = slog[idx[id]] || {};
      var rec = { id: id, date: (c || b || n || {}).date || old.date, conditioning: !!(c || old.conditioning), boxing: !!(b || old.boxing), bonus: !!(n || old.bonus),
        xp: { condicionamento: c ? Number(c.xp) || 0 : (old.xp || {}).condicionamento || 0, boxe: b ? Number(b.xp) || 0 : (old.xp || {}).boxe || 0, bonus: n ? Number(n.xp) || 0 : (old.xp || {}).bonus || 0 } };
      rec.xp.total = rec.xp.condicionamento + rec.xp.boxe + rec.xp.bonus;
      rec.status = rec.conditioning && rec.boxing ? 'condicionamento + boxe' : rec.conditioning ? 'somente condicionamento' : 'somente boxe';
      if (JSON.stringify(old) !== JSON.stringify(rec)) { if (idx[id] == null) { idx[id] = slog.length; slog.push(rec); } else slog[idx[id]] = rec; sch = true; }
    });
    if (sch) jset(K_SES, slog.slice(-500));

    /* histórico permanente (o app guarda só as últimas 60): entra cada atividade nova, sem duplicar */
    var log = jget(K_LOG, []); if (!Array.isArray(log)) log = [];
    var have = {}, now = {}, lch = false;
    log.forEach(function (e) { have[e.k] = (have[e.k] || 0) + 1; });
    var fresh = [];
    p.history.filter(validDate).forEach(function (e) { var k = keyOf(e); now[k] = (now[k] || 0) + 1; });
    var seen = {};
    p.history.filter(validDate).slice().reverse().forEach(function (e) {   // do mais antigo para o mais novo
      var k = keyOf(e); seen[k] = (seen[k] || 0) + 1;
      if (seen[k] > (have[k] || 0)) { fresh.push({ k: k, hid: e.id, date: e.date, type: e.type || 'boxe', name: e.name || '', minutes: Number(e.minutes) || 0, rounds: Number(e.rounds) || 0, xp: Number(e.xp) || 0 }); }
    });
    if (fresh.length) { log = log.concat(fresh).slice(-LOG_MAX); jset(K_LOG, log); lch = true; }
    var newAch = [];
    var curA = Array.isArray(p.achievements) ? p.achievements : [];
    evaluate(p, log, slog).forEach(function (id) { if (curA.indexOf(id) < 0) newAch.push(id); });
    if (newAch.length) { p.achievements = curA.concat(newAch); jset(K_PROG, p); }
    if (newAch.length && typeof document !== 'undefined') toast(newAch.length === 1 ? 'Conquista desbloqueada: ' + conqName(newAch[0]) : newAch.length + ' conquistas desbloqueadas!');
    if (granted.length && typeof document !== 'undefined') toast('Sessão combinada completa! +' + BONUS + ' XP de bônus');
    return { granted: granted, logged: fresh.length, achievements: newAch, changed: changed || sch || lch || newAch.length > 0 };
  }

  function stats(p, log, tdy) {
    var acts = log.filter(function (e) { return e.type !== 'bonus-combinada'; });
    var wk = weekStart(tdy), days = {};
    acts.forEach(function (e) { if (weekStart(e.date) === wk) days[e.date] = (days[e.date] || 0) + 1; });
    var week = []; for (var i = 0; i < 7; i++) { var d = addDays(wk, i); week.push({ date: d, done: !!days[d], count: days[d] || 0 }); }
    var weeks = []; for (var j = 7; j >= 0; j--) weeks.push(addDays(wk, -7 * j));
    var inW = function (w) { return log.filter(function (e) { return weekStart(e.date) === w; }); };
    var isC = function (e) { return e.type === 'condicionamento' || e.type === 'forca'; };
    var cond = weeks.map(function (w) { var c = inW(w).filter(isC); return { week: w, minutes: sum(c, 'minutes'), sessions: c.length }; });
    var condAll = log.filter(isC);
    var base = Math.max(0, (Number(p.xp) || 0) - sum(log, 'xp'));
    var acc = base + sum(log.filter(function (e) { return weekStart(e.date) < weeks[0]; }), 'xp');
    var xpLine = weeks.map(function (w) { acc += sum(inW(w), 'xp'); return { week: w, xp: acc }; });
    var xp = Number(p.xp) || 0;
    return { total: Math.max(acts.length, Number(p.sessions) || 0), week: week, daysTrained: week.filter(function (x) { return x.done; }).length, weekActs: week.reduce(function (t, x) { return t + x.count; }, 0),
      cond: cond, condSessions: condAll.length, condMinutes: sum(condAll, 'minutes'), xp: xp, level: Math.floor(xp / 250) + 1, toNext: 250 - (xp % 250), xpLine: xpLine,
      history: log.slice().reverse().slice(0, 30) };
  }

  if (typeof module !== 'undefined') module.exports = { guard: evaluateGuard, GUARD: GUARD, reconcile: reconcile, stats: stats, weekStart: weekStart, evaluate: evaluate, merge: merge, defs: CONQ };
  if (typeof document === 'undefined') return;
  window.BHEvolucao = { reconcile: reconcile, stats: stats };
  window.BHConquistas = { merge: merge, evaluate: evaluate };
  window.BHGuard = { evaluate: evaluateGuard, notify: notifyGuard, message: function (r) { return GMSG[r] || r; } };

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function toast(msg) {
    var t = document.createElement('div'); t.setAttribute('role', 'status');
    t.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:2147483000;max-width:88vw;padding:12px 18px;border-radius:14px;background:hsl(var(--primary));color:hsl(var(--primary-foreground));font:700 14px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4);text-align:center';
    t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4500);
  }
  var LAB = { boxe: 'Boxe', condicionamento: 'Condicionamento', 'bonus-combinada': 'Bônus' };
  var CARD = 'border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:16px;padding:16px';
  var MUT = 'font-size:12px;color:hsl(var(--muted-foreground));margin:0';
  function bars(arr, key, unit) {
    var mx = Math.max(1, Math.max.apply(null, arr.map(function (x) { return x[key]; })));
    return '<div style="display:flex;align-items:flex-end;gap:6px;height:90px">' + arr.map(function (x) {
      var h = Math.max(3, Math.round(x[key] / mx * 80));
      return '<div style="flex:1;text-align:center"><div style="font-size:10px;color:hsl(var(--muted-foreground))">' + x[key] + '</div><div title="semana de ' + x.week + '" style="height:' + h + 'px;border-radius:6px 6px 2px 2px;background:hsl(var(--primary));margin-top:2px"></div></div>';
    }).join('') + '</div><div style="display:flex;gap:6px;margin-top:4px">' + arr.map(function (x) { return '<div style="flex:1;text-align:center;font-size:10px;color:hsl(var(--muted-foreground))">' + x.week.slice(8, 10) + '/' + x.week.slice(5, 7) + '</div>'; }).join('') + '</div>' + (unit ? '<p style="' + MUT + ';margin-top:6px">' + unit + '</p>' : '');
  }
  var showAll = false;
  function panelHtml(s) {
    var dots = s.week.map(function (d, i) { return '<div style="text-align:center"><div style="width:28px;height:28px;border-radius:50%;margin:0 auto;background:' + (d.done ? 'hsl(var(--primary))' : 'hsl(var(--muted))') + ';color:' + (d.done ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))') + ';display:grid;place-items:center;font-size:12px;font-weight:700">' + (d.done ? (d.count > 1 ? d.count : '✓') : '') + '</div><div style="font-size:10px;margin-top:3px;color:hsl(var(--muted-foreground))">' + 'SDTQQSS'.charAt((i + 1) % 7 === 0 ? 0 : i + 1 > 6 ? 0 : i + 1).replace('S', i === 5 ? 'S' : i === 6 ? 'D' : 'S') + '</div></div>'; }).join('');
    var days = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
    dots = s.week.map(function (d, i) { return '<div style="text-align:center"><div style="width:28px;height:28px;border-radius:50%;margin:0 auto;background:' + (d.done ? 'hsl(var(--primary))' : 'hsl(var(--muted))') + ';color:hsl(var(--primary-foreground));display:grid;place-items:center;font-size:12px;font-weight:700">' + (d.done ? (d.count > 1 ? d.count : '✓') : '') + '</div><div style="font-size:10px;margin-top:3px;color:hsl(var(--muted-foreground))">' + days[i] + '</div></div>'; }).join('');
    var tot = {}, run = {}; s.history.forEach(function (x) { var k = x.date + '|' + x.type + '|' + x.name; tot[k] = (tot[k] || 0) + 1; });
    s.history.slice().reverse().forEach(function (x) { var k = x.date + '|' + x.type + '|' + x.name; run[k] = (run[k] || 0) + 1; x.nth = tot[k] > 1 ? run[k] : 0; });
    var list = (showAll ? s.history : s.history.slice(0, 8)).map(function (e) {
      return '<div style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid hsl(var(--border));font-size:13px"><div><strong>' + esc(LAB[e.type] || 'Treino') + '</strong> · ' + esc(e.name || (e.type === 'boxe' ? 'Treino de boxe' : '')) + '<div style="' + MUT + '">' + e.date.slice(8, 10) + '/' + e.date.slice(5, 7) + (e.nth ? ' · ' + e.nth + 'ª do dia' : '') + (e.minutes ? ' · ' + e.minutes + ' min' : '') + '</div></div><div style="font-weight:700;white-space:nowrap">+' + e.xp + ' XP</div></div>';
    }).join('') || '<p style="' + MUT + '">Nenhuma atividade registrada ainda. Conclua um treino para começar.</p>';
    var stat = function (v, l) { return '<div style="' + CARD + '"><div style="font-size:26px;font-weight:900;line-height:1">' + v + '</div><p style="' + MUT + ';margin-top:4px">' + l + '</p></div>'; };
    return '<div style="display:grid;gap:12px"><div><span style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:hsl(var(--primary));font-weight:700">Evolução do atleta</span><h2 class="font-display" style="margin:6px 0 0;font-size:clamp(34px,10vw,52px);line-height:.95;font-weight:900;text-transform:uppercase">SEU <span style="color:hsl(var(--primary))">DESENVOLVIMENTO.</span></h2></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + stat(s.total, 'treinos concluídos') + stat(s.xp + ' XP', 'XP total · nível ' + s.level + ' (faltam ' + s.toNext + ')') + '</div>' +
      '<div style="' + CARD + '"><strong style="font-size:14px">Frequência semanal</strong><p style="' + MUT + ';margin:2px 0 10px">Você treinou ' + s.daysTrained + ' de 7 dias nesta semana · ' + s.weekActs + ' atividade' + (s.weekActs === 1 ? '' : 's') + ' no total</p><div style="display:flex;justify-content:space-between">' + dots + '</div></div>' +
      '<div style="' + CARD + '"><strong style="font-size:14px">Evolução do condicionamento</strong><p style="' + MUT + ';margin:2px 0 10px">' + s.condSessions + ' sessões · ' + s.condMinutes + ' min no total</p>' + bars(s.cond, 'minutes', 'Minutos de condicionamento por semana (últimas 8 semanas)') + '</div>' +
      '<div style="' + CARD + '"><strong style="font-size:14px">Progresso ao longo do tempo</strong><p style="' + MUT + ';margin:2px 0 10px">XP acumulado ao fim de cada semana</p>' + bars(s.xpLine, 'xp', '') + '</div>' +
      '<div style="' + CARD + '"><strong style="font-size:14px">Histórico de atividades</strong><div style="margin-top:8px">' + list + '</div>' + (s.history.length > 8 ? '<button data-bh-more style="margin-top:8px;background:none;border:0;color:hsl(var(--primary));font-weight:700;padding:8px 0;cursor:pointer">' + (showAll ? 'Mostrar menos' : 'Ver mais') + '</button>' : '') + '</div></div>';
  }
  function anchor() {
    var els = document.querySelectorAll('div,span,p,h2,h3');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.children.length === 0 && /^meta da semana$/i.test(e.textContent.trim())) {
        var n = e;
        while (n.parentElement && !/max-w-\[1050px\]/.test(n.parentElement.className || '')) n = n.parentElement;
        return n.parentElement ? n : null;
      }
    }
    return null;
  }
  function mount() {
    var box = document.getElementById('bh-evolucao');
    if (location.pathname !== '/progress') { if (box) box.remove(); return; }
    var p = readProgress(), log = jget(K_LOG, []), s = stats(p, Array.isArray(log) ? log : [], today());
    var sig = [s.total, s.xp, s.daysTrained, s.history.length, s.history[0] ? s.history[0].k : '', showAll].join('|');
    if (box && box.getAttribute('data-sig') === sig) return;
    if (!box) {
      var a = anchor(), root = document.querySelector('[class*="max-w-[1050px]"]');
      if (!a && !root) return;
      box = document.createElement('section'); box.id = 'bh-evolucao'; box.style.cssText = 'margin:0 0 28px';
      if (a) a.parentElement.insertBefore(box, a); else root.appendChild(box);
    }
    box.setAttribute('data-sig', sig); box.innerHTML = panelHtml(s);
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-bh-more]')) { showAll = !showAll; mount(); } });
  reconcile();
  setInterval(function () { reconcile(); mount(); }, 1500);
})();
