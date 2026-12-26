/* Boxing Home — Planos: planos prontos, personalização, semana e progresso. Criado por Duarte. */
(function () {
  'use strict';
  var DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], FULL = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  var K_PROG = 'boxing-home:progress', K_PLAN = 'boxing-home:weekly-plan', K_CUSTOM = 'boxing-home:custom-plan';
  var STYLES = { Leve: ['Combos básicos', 'Passadas básicas', 'Jab em todas as alturas', 'Bloqueio e resposta'], Moderada: ['Combo e saída', 'Contra ao jab', 'Pés e combos', 'Direto e depois'], Intensa: ['Sequências avançadas', 'Plexo e costelas', 'Defesa em sequência', 'Contra ao direto'] };
  var KIND = { boxe: 'Boxe', forca: 'Força', condicionamento: 'Condicionamento' };
  var TYPES = [['rest', 'Descanso'], ['boxe', 'Boxe'], ['condicionamento', 'Condicionamento'], ['forca', 'Força']];
  var PRESET = { 2: ['Ter', 'Sáb'], 3: ['Seg', 'Qua', 'Sex'], 4: ['Seg', 'Ter', 'Qui', 'Sáb'], 5: ['Seg', 'Ter', 'Qua', 'Sex', 'Sáb'], 6: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] };

  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function today() { return new Date().toISOString().slice(0, 10); }
  function addDays(s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
  function weekStart(s) { var d = new Date(s + 'T12:00:00'), w = d.getDay(); return addDays(s, w === 0 ? -6 : 1 - w); }
  function weekDates() { var m = weekStart(today()); return DAYS.map(function (_, i) { return addDays(m, i); }); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plans() { var P = window.__BHP; return P && P.nd ? P.nd : []; }
  function selId() { return (jget(K_PLAN, {}) || {}).selectedPlan || 'beginner'; }
  function selPlan() { var a = plans(), id = selId(); return a.filter(function (p) { return p.id === id; })[0] || a[0]; }
  function minutesOf(s) {
    if (!s) return 0; if (s.kind === 'boxe') return 25;
    var ex = s.exercises || [], per = ex.reduce(function (t, e) { return t + (e.unit === 'seconds' ? Number(e.target) || 40 : (Number(e.target) || 10) * 3) + 15; }, 0);
    return Math.max(10, Math.round(((s.warmup || []).length * 45 + (s.rounds || 1) * per + (s.cooldown || []).length * 45) / 60));
  }
  function equipOf(p) {
    var k = {}; p.schedule.forEach(function (d) { if (d.session) k[d.session.kind] = 1; });
    var out = ['Nenhum equipamento obrigatório']; if (k.forca) out.push('cadeira ou parede (opcionais)'); if (k.boxe) out.push('espaço livre para golpes no ar'); return out.join(' · ');
  }

  /* ---------- estado derivado do progresso (única fonte de verdade: o histórico do app) ---------- */
  function week(plan) {
    var hist = (jget(K_PROG, {}).history || []).filter(function (e) { return e && e.date; }), dates = weekDates(), t = today(), used = {}, rows = [], total = 0, done = 0;
    plan.schedule.forEach(function (d, i) {
      var date = dates[i], row = { day: FULL[i], date: date, today: date === t, rest: !d.session, entry: d };
      if (d.session) {
        total++; var kind = d.session.kind, fam = kind === 'boxe' ? ['boxe'] : ['forca', 'condicionamento'], key = date + fam[0], n = hist.filter(function (e) { return e.date === date && fam.indexOf(e.type) >= 0; }).length;
        if (n > (used[key] || 0)) { used[key] = (used[key] || 0) + 1; row.done = true; done++; }
      }
      rows.push(row);
    });
    var log = hist.filter(function (e) { return dates.indexOf(e.date) >= 0 && (e.type === 'boxe' || e.type === 'forca' || e.type === 'condicionamento'); });
    return { rows: rows, total: total, done: done, left: total - done, pct: total ? Math.round(done / total * 100) : 0, log: log };
  }
  function status(r) { return r.rest ? 'Descanso' : r.done ? 'Concluído' : r.today ? 'Hoje' : r.date < today() ? 'Pendente (atrasado)' : 'Pendente'; }

  if (typeof module !== 'undefined') module.exports = { week: week, minutesOf: minutesOf, weekStart: weekStart };
  if (typeof document === 'undefined') return;

  /* ---------- ações ---------- */
  function startSession(name, kind) {
    var els = [].slice.call(document.querySelectorAll('button,a')).filter(function (e) { return /^(preparar|treinar boxe)$/i.test(e.textContent.trim()); }), hit = null;
    els.forEach(function (e) { if (hit) return; var n = e; for (var i = 0; i < 7 && n; i++, n = n.parentElement) { if (n.textContent.indexOf(name) >= 0 && n.textContent.length < 1400) { hit = e; return; } } });
    if (kind === 'boxe') { try { sessionStorage.setItem('bh-pending-style', name.replace(/^Boxe:\s*/, '')); } catch (e) {} }
    if (hit) { hit.click(); return; }
    if (kind === 'boxe') { history.pushState(null, '', '/train'); window.dispatchEvent(new PopStateEvent('popstate')); return; }
    window.alert('Toque em “Preparar” no dia correspondente, na lista abaixo.');
  }
  function usePlan(id) { localStorage.setItem(K_PLAN, JSON.stringify({ selectedPlan: id })); location.reload(); }
  function restore() {
    var c = jget(K_CUSTOM, null); if (!c) return;
    if (!window.confirm('Voltar para a programação original? O plano personalizado será apagado.')) return;
    localStorage.removeItem(K_CUSTOM); localStorage.setItem(K_PLAN, JSON.stringify({ selectedPlan: c.baseId && c.baseId !== 'custom' ? c.baseId : 'beginner' })); location.reload();
  }
  var tab = 'semana', form = null;
  function blank() {
    var c = jget(K_CUSTOM, null);
    if (c && c.days) { var d = {}; DAYS.forEach(function (x) { d[x] = c.days[x] ? c.days[x].type : 'rest'; }); return { name: c.name, days: d, intensity: c.levelLabel || 'Moderada', minutes: c.minutes || 45 }; }
    return { name: 'Meu plano', days: { Seg: 'boxe', Ter: 'rest', Qua: 'condicionamento', Qui: 'rest', Sex: 'boxe', 'Sáb': 'forca', Dom: 'rest' }, intensity: 'Moderada', minutes: 45 };
  }
  function generate(n, mods) {
    var days = PRESET[n] || PRESET[3], d = {}, k = 0; DAYS.forEach(function (x) { d[x] = 'rest'; });
    days.forEach(function (x) { d[x] = mods[k++ % mods.length]; }); return d;
  }
  function saveCustom() {
    var f = form, base = selId(), days = {}, boxK = 0, roundsFor = Math.max(1, Math.round((Number(f.minutes) - 3) / 4.3));
    var n = DAYS.filter(function (x) { return f.days[x] !== 'rest'; }).length;
    if (!n) { window.alert('Escolha pelo menos um dia de treino.'); return; }
    DAYS.forEach(function (x) {
      var t = f.days[x];
      if (t === 'rest') days[x] = { type: 'rest' };
      else if (t === 'boxe') { var st = STYLES[f.intensity][boxK++ % 4]; days[x] = { type: 'boxe', name: 'Boxe: ' + st, desc: 'Abra Treinar, escolha “' + st + '” e siga os rounds guiados.' }; }
      else days[x] = { type: t, rounds: roundsFor };
    });
    var obj = { name: (f.name || 'Meu plano').slice(0, 40), levelLabel: f.intensity, minutes: Number(f.minutes), baseId: base === 'custom' ? (jget(K_CUSTOM, {}) || {}).baseId || 'beginner' : base, days: days,
      description: n + ' dias por semana · intensidade ' + f.intensity.toLowerCase() + ' · cerca de ' + f.minutes + ' min por sessão.' };
    localStorage.setItem(K_CUSTOM, JSON.stringify(obj)); localStorage.setItem(K_PLAN, JSON.stringify({ selectedPlan: 'custom' })); location.reload();
  }

  /* ---------- telas ---------- */
  var CARD = 'border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:16px;padding:14px';
  var MUT = 'font-size:12px;color:hsl(var(--muted-foreground));margin:0';
  function btn(attr, t, pri) { return '<button ' + attr + ' style="border-radius:12px;padding:11px 14px;font-weight:700;font-size:13px;min-height:42px;cursor:pointer;' + (pri ? 'background:hsl(var(--primary));color:hsl(var(--primary-foreground));border:0' : 'background:hsl(var(--muted));color:hsl(var(--foreground));border:1px solid hsl(var(--border))') + '">' + t + '</button>'; }
  function tabs() { return '<div style="display:flex;gap:8px;overflow-x:auto">' + [['semana', 'Minha semana'], ['prontos', 'Planos prontos'], ['custom', 'Personalizar meu plano']].map(function (t) { return '<button data-bh-stab="' + t[0] + '" style="flex:none;padding:10px 14px;border-radius:999px;font-weight:700;font-size:13px;cursor:pointer;border:1px solid hsl(var(--border));' + (tab === t[0] ? 'background:hsl(var(--primary));color:hsl(var(--primary-foreground))' : 'background:hsl(var(--card));color:hsl(var(--foreground))') + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
  function viewSemana() {
    var plan = selPlan(); if (!plan) return '<p style="' + MUT + '">Carregando planos…</p>';
    var w = week(plan), badge = { 'Concluído': 'hsl(var(--primary))', 'Hoje': 'hsl(var(--accent))' };
    var rows = w.rows.map(function (r, i) {
      var s = r.entry.session, st = status(r), c = badge[st] || 'hsl(var(--muted))';
      return '<div style="' + CARD + ';' + (r.today ? 'border-color:hsl(var(--primary))' : '') + '"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>' + r.day + ' <span style="' + MUT + '">' + r.date.slice(8, 10) + '/' + r.date.slice(5, 7) + '</span></strong>' +
        '<span style="padding:3px 10px;border-radius:99px;font-size:11px;font-weight:700;background:' + c + ';color:' + (badge[st] ? 'hsl(var(--primary-foreground))' : 'hsl(var(--muted-foreground))') + '">' + st + '</span></div>' +
        (s ? '<div style="margin-top:6px;font-size:14px"><b>' + esc(s.name) + '</b> · ' + (KIND[s.kind] || s.kind) + ' · ~' + minutesOf(s) + ' min</div>' +
          '<details style="margin-top:4px"><summary style="cursor:pointer;font-size:12px;color:hsl(var(--primary));font-weight:700">Detalhes da sessão</summary><p style="' + MUT + ';margin:6px 0">' + esc(s.description || '') + '</p>' +
          ((s.exercises || []).length ? '<p style="' + MUT + '">' + (s.rounds || 1) + ' rounds · ' + s.exercises.map(function (e) { return esc(e.name); }).join(', ') + '</p>' : '<p style="' + MUT + '">Rounds guiados no timer de boxe, na aba Treinar.</p>') + '</details>' +
          (r.done ? '' : '<div style="margin-top:8px">' + btn('data-bh-start="' + esc(s.name) + '|' + s.kind + '"', 'Iniciar treino', r.today) + '</div>')
          : '<p style="' + MUT + ';margin-top:6px">' + esc(r.entry.recovery || 'Dia de descanso.') + '</p>') + '</div>';
    }).join('');
    var hist = w.log.map(function (e) { return '<div style="display:flex;justify-content:space-between;font-size:13px;padding:6px 0;border-top:1px solid hsl(var(--border))"><span>' + e.date.slice(8, 10) + '/' + e.date.slice(5, 7) + ' · ' + (KIND[e.type] || e.type) + (e.name ? ' · ' + esc(e.name) : '') + '</span><b>+' + (e.xp || 0) + ' XP</b></div>'; }).join('') || '<p style="' + MUT + '">Nenhum treino concluído nesta semana ainda.</p>';
    return '<div style="display:grid;gap:10px"><div style="' + CARD + '"><div style="display:flex;justify-content:space-between;align-items:baseline"><strong>' + esc(plan.name) + '</strong><span style="' + MUT + '">' + esc(plan.level) + '</span></div>' +
      '<div style="height:8px;border-radius:99px;background:hsl(var(--muted));overflow:hidden;margin:10px 0 6px"><div style="height:100%;width:' + w.pct + '%;background:hsl(var(--primary))"></div></div>' +
      '<p style="' + MUT + '">' + w.pct + '% concluído · ' + w.done + ' feita' + (w.done === 1 ? '' : 's') + ' · ' + w.left + ' restante' + (w.left === 1 ? '' : 's') + ' nesta semana</p></div>' + rows +
      '<div style="' + CARD + '"><strong style="font-size:14px">Histórico da semana</strong><div style="margin-top:6px">' + hist + '</div></div>' +
      (jget(K_CUSTOM, null) ? '<div>' + btn('data-bh-restore', 'Restaurar programação original') + '</div>' : '') + '</div>';
  }
  function viewProntos() {
    var cur = selId();
    return '<div style="display:grid;gap:10px">' + plans().filter(function (p) { return p.id !== 'custom'; }).map(function (p) {
      var ss = p.schedule.filter(function (d) { return d.session; }).map(function (d) { return d.session; }), mins = ss.map(minutesOf), avg = ss.length ? Math.round(mins.reduce(function (a, b) { return a + b; }, 0) / ss.length) : 0;
      var row = function (l, v) { return '<div style="display:flex;gap:8px;font-size:13px;padding:3px 0"><span style="min-width:96px;color:hsl(var(--muted-foreground))">' + l + '</span><span>' + v + '</span></div>'; };
      return '<div style="' + CARD + (cur === p.id ? ';border-color:hsl(var(--primary))' : '') + '"><strong style="font-size:16px">' + esc(p.name) + '</strong>' + (cur === p.id ? ' <span style="font-size:11px;color:hsl(var(--primary));font-weight:700">EM USO</span>' : '') +
        row('Objetivo', esc(p.description)) + row('Nível', esc(p.level)) + row('Frequência', p.sessionsPerWeek + ' sessões por semana') + row('Duração', 'ciclo semanal contínuo · ~' + avg + ' min por sessão') +
        row('Sessões', ss.map(function (s) { return esc(s.name); }).join('; ')) + row('Equipamentos', equipOf(p)) + (cur === p.id ? '' : '<div style="margin-top:8px">' + btn('data-bh-use="' + p.id + '"', 'Usar este plano', true) + '</div>') + '</div>';
    }).join('') + '</div>';
  }
  function viewCustom() {
    if (!form) form = blank();
    var sel = function (id, val, opts) { return '<select data-bh-sf="' + id + '" style="padding:10px;border-radius:10px;border:1px solid hsl(var(--border));background:hsl(var(--background));color:hsl(var(--foreground));font-size:14px">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; };
    var n = DAYS.filter(function (x) { return form.days[x] !== 'rest'; }).length, rest = 7 - n;
    return '<div style="display:grid;gap:10px"><div style="' + CARD + ';display:grid;gap:10px"><strong>Monte sua semana</strong><p style="' + MUT + '">Escolha o que fazer em cada dia. Dias em “Descanso” são os seus dias de recuperação.</p>' +
      '<input data-bh-sf="name" value="' + esc(form.name) + '" maxlength="40" style="padding:10px;border-radius:10px;border:1px solid hsl(var(--border));background:hsl(var(--background));color:hsl(var(--foreground));font-size:15px" placeholder="Nome do plano">' +
      DAYS.map(function (x, i) { return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="font-size:14px;font-weight:600;min-width:80px">' + FULL[i] + '</span>' + sel('day:' + x, form.days[x], TYPES) + '</div>'; }).join('') +
      '<p style="' + MUT + '">' + n + ' dia' + (n === 1 ? '' : 's') + ' de treino por semana · ' + rest + ' de descanso</p></div>' +
      '<div style="' + CARD + ';display:grid;gap:8px"><strong>Atalho: distribuir automaticamente</strong><div style="display:flex;gap:6px;flex-wrap:wrap">' + [2, 3, 4, 5, 6].map(function (k) { return btn('data-bh-gen="' + k + '"', k + ' dias'); }).join('') + '</div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;font-size:13px">' + [['boxe', 'Boxe'], ['condicionamento', 'Condicionamento'], ['forca', 'Força']].map(function (m) { return '<label><input type="checkbox" data-bh-mod="' + m[0] + '" checked> ' + m[1] + '</label>'; }).join('') + '</div></div>' +
      '<div style="' + CARD + ';display:grid;gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><span style="font-weight:600">Intensidade</span>' + sel('intensity', form.intensity, [['Leve', 'Leve'], ['Moderada', 'Moderada'], ['Intensa', 'Intensa']]) + '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-weight:600">Duração por sessão</span>' + sel('minutes', form.minutes, [[30, '30 min'], [45, '45 min'], [60, '60 min']]) + '</div></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' + btn('data-bh-save', 'Salvar e usar meu plano', true) + (jget(K_CUSTOM, null) ? btn('data-bh-restore', 'Restaurar programação original') : '') + '</div></div>';
  }
  function render(box) {
    box.innerHTML = '<div style="display:grid;gap:12px"><div><span style="font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:hsl(var(--primary));font-weight:700">Seu plano</span><h2 class="font-display" style="margin:6px 0 0;font-size:clamp(30px,9vw,44px);line-height:.95;font-weight:900;text-transform:uppercase">SUGESTÕES <span style="color:hsl(var(--primary))">E SEMANA.</span></h2></div>' + tabs() +
      (tab === 'semana' ? viewSemana() : tab === 'prontos' ? viewProntos() : viewCustom()) + '</div>';
  }
  function mount() {
    var box = document.getElementById('bh-planos');
    if (location.pathname !== '/plans') { if (box) box.remove(); return; }
    var root = document.querySelector('[data-testid="page-weekly-plans"]'); if (!root || !plans().length) return;
    var h = (jget(K_PROG, {}).history || []).length, sig = [tab, selId(), h, plans().length, today()].join('|');
    if (!box) { box = document.createElement('section'); box.id = 'bh-planos'; box.style.cssText = 'margin:0 0 28px'; root.insertBefore(box, root.firstChild); }
    if (tab !== 'custom' && box.getAttribute('data-sig') === sig) return;
    if (tab === 'custom' && box.getAttribute('data-sig') === sig + '|c' && box.querySelector('[data-bh-sf]')) return;
    box.setAttribute('data-sig', tab === 'custom' ? sig + '|c' : sig); render(box);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var a = t.closest('[data-bh-stab]'); if (a) { tab = a.getAttribute('data-bh-stab'); var b0 = document.getElementById('bh-planos'); if (b0) { b0.removeAttribute('data-sig'); mount(); } return; }
    a = t.closest('[data-bh-start]'); if (a) { var p = a.getAttribute('data-bh-start').split('|'); startSession(p[0], p[1]); return; }
    a = t.closest('[data-bh-use]'); if (a) { usePlan(a.getAttribute('data-bh-use')); return; }
    if (t.closest('[data-bh-restore]')) { restore(); return; }
    if (t.closest('[data-bh-save]')) { saveCustom(); return; }
    a = t.closest('[data-bh-gen]'); if (a) {
      var mods = [].slice.call(document.querySelectorAll('[data-bh-mod]')).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-bh-mod'); });
      if (!mods.length) { window.alert('Marque pelo menos uma modalidade.'); return; }
      form.days = generate(Number(a.getAttribute('data-bh-gen')), mods); var b1 = document.getElementById('bh-planos'); if (b1) render(b1);
    }
  });
  document.addEventListener('change', function (e) {
    var f = e.target.getAttribute && e.target.getAttribute('data-bh-sf'); if (!f || !form) return;
    if (f.indexOf('day:') === 0) { form.days[f.slice(4)] = e.target.value; var b = document.getElementById('bh-planos'); if (b) render(b); }
    else form[f] = e.target.value;
  });
  document.addEventListener('input', function (e) { if (e.target.getAttribute && e.target.getAttribute('data-bh-sf') === 'name' && form) form.name = e.target.value; });
  setInterval(mount, 600);
})();
