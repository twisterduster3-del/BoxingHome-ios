/* Boxing Home — trilha do iniciante e mapa de alvos. Criado por Duarte. */
(function () {
  'use strict';
  var D = {"f": [["jab", "Jab", "Golpes"], ["direto", "Direto", "Golpes"], ["cruzado", "Cruzado", "Golpes"], ["cruzado-de-frente", "Cruzado de frente", "Golpes"], ["gancho", "Gancho", "Golpes"], ["uppercut", "Uppercut", "Golpes"], ["golpe-no-corpo", "Golpe no corpo", "Golpes"], ["jab-plexo-esquiva", "Jab ao plexo com esquiva", "Golpes"], ["direto-plexo-esquiva", "Direto ao plexo com esquiva", "Golpes"], ["guarda-alta", "Guarda alta", "Guardas"], ["guarda-lateral", "Guarda lateral", "Guardas"], ["peek-a-boo", "Peek-a-boo", "Guardas"], ["philly-shell", "Philly shell", "Guardas"], ["guarda-cruzada", "Guarda cruzada", "Guardas"], ["guarda-estendida", "Guarda estendida", "Guardas"], ["guarda-baixa", "Guarda baixa", "Guardas"], ["esquiva", "Esquiva", "Defesas"], ["bloqueio", "Bloqueio", "Defesas"], ["aparar", "Aparar", "Defesas"], ["passo-a-frente", "Passo à frente", "Passadas"], ["passo-atras", "Passo atrás", "Passadas"], ["passo-lateral", "Passo lateral", "Passadas"], ["pivo", "Pivô", "Passadas"], ["deslocamento-circular", "Deslocamento circular", "Passadas"], ["jab-duplo", "Jab duplo", "Golpes"], ["jab-ao-corpo", "Jab ao corpo", "Golpes"], ["gancho-de-tras", "Gancho de trás", "Golpes"], ["uppercut-frente", "Uppercut de frente", "Golpes"], ["overhand", "Overhand", "Golpes"], ["slip-esquerda", "Slip para dentro", "Defesas"], ["slip-direita", "Slip para fora", "Defesas"], ["bob-weave", "Bob and weave", "Defesas"], ["roll-ombro", "Roll de ombro", "Defesas"], ["pull-counter", "Pull (puxar para trás)", "Defesas"], ["passo-45", "Passo em 45°", "Passadas"], ["l-step", "L-step", "Passadas"], ["in-out", "Entrada e saída", "Passadas"], ["combo-1-2", "Combinação 1-2", "Combinações"], ["combo-1-2-3", "Combinação 1-2-3", "Combinações"], ["combo-corpo-cabeca", "Corpo e cabeça", "Combinações"], ["combo-defesa-resposta", "Defesa e resposta", "Combinações"], ["combo-1-1-2", "Combo 1-1-2", "Combinações"], ["combo-1-2-3-2", "Combo 1-2-3-2", "Combinações"], ["combo-1-2-3-4", "Combo 1-2-3-4", "Combinações"], ["combo-1-2-5-2", "Combo 1-2-5-2", "Combinações"], ["combo-1-6-3-2", "Combo 1-6-3-2", "Combinações"], ["combo-1-3-2", "Combo 1-3-2", "Combinações"], ["combo-2-3-2", "Combo 2-3-2", "Combinações"], ["combo-3-2-3", "Combo 3-2-3", "Combinações"], ["combo-1-2-esquiva-2", "Combo 1-2, esquiva e direto", "Combinações"], ["combo-1-2-3-corpo", "Combo 1-2-3 ao corpo", "Combinações"], ["combo-jab-corpo-cabeca", "Jab ao corpo e jab à cabeça", "Combinações"], ["combo-gancho-dois-niveis", "Gancho nas costelas e cruzado na cabeça", "Combinações"], ["combo-1-2-recuo", "Combo 1-2 e recuo", "Combinações"], ["combo-direto-plexo-gancho", "Direto no plexo e cruzado", "Combinações"], ["combo-uppercut-gancho", "Uppercut de trás e cruzado", "Combinações"], ["aquec-ombros", "Rotação de ombros e braços", "Condicionamento"], ["aquec-quadril", "Rotação de tronco e quadril", "Condicionamento"], ["aquec-pulinho", "Pulinhos leves (bounce)", "Condicionamento"], ["aquec-sombra-leve", "Sombra leve", "Condicionamento"], ["volta-calma", "Alongamento e volta à calma", "Condicionamento"], ["corda-imaginaria", "Corda imaginária", "Condicionamento"], ["shadowboxing", "Shadowboxing", "Condicionamento"], ["finta", "Finta (feint)", "Golpes"], ["clinche-conceito", "Clinch (conceito)", "Defesas"], ["up-jab", "Up-jab", "Golpes"], ["flicker-jab", "Flicker jab", "Golpes"], ["power-jab", "Power jab", "Golpes"], ["check-hook", "Check hook", "Combinações"], ["shovel-hook", "Shovel hook", "Golpes"], ["duck", "Duck (agachar no eixo)", "Defesas"], ["contra-esquiva-direto", "Esquiva e direto", "Defesas"], ["contra-aparar-direto", "Apara e direto", "Defesas"], ["contra-roll-cruzado", "Roll no ombro e cruzado", "Defesas"], ["contra-duck-gancho", "Abaixa e gancho nas costelas", "Defesas"], ["contra-bob-gancho", "Bob and weave e gancho", "Defesas"], ["contra-bloqueio-direto", "Bloqueio e direto", "Defesas"], ["contra-recuo-jab", "Passo atrás e jab", "Defesas"], ["contra-lateral-jab", "Lateral e jab", "Defesas"]], "trail": [["Aquecimento", ["aquec-ombros", "aquec-quadril", "aquec-pulinho"]], ["Postura e guarda", ["guarda-alta", "guarda-lateral"]], ["Movimento", ["passo-a-frente", "passo-atras", "passo-lateral", "pivo"]], ["Golpes básicos", ["jab", "direto", "cruzado", "gancho", "uppercut"]], ["Defesa", ["bloqueio", "esquiva", "slip-esquerda", "slip-direita", "aparar"]], ["Contragolpes e combos", ["contra-esquiva-direto", "contra-aparar-direto", "combo-1-2", "combo-1-2-3", "combo-defesa-resposta"]], ["Sombra e fechamento", ["shadowboxing", "corda-imaginaria", "volta-calma"]]]};
  var NAMES = {}, K = 'boxing-home:learned';
  D.f.forEach(function (x) { NAMES[x[0]] = x[1]; });

  function get() { try { var a = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function put(a) { try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) {} }
  function has(s) { return get().indexOf(s) >= 0; }
  function toggle(s) { var a = get(), i = a.indexOf(s); if (i >= 0) a.splice(i, 1); else a.push(s); put(a); return i < 0; }
  function count() { return get().filter(function (s) { return NAMES[s]; }).length; }
  function order() { var o = []; D.trail.forEach(function (st) { st[1].forEach(function (s) { o.push(s); }); }); return o; }
  function next(from) {
    var o = order(), L = get(), i = from ? o.indexOf(from) : -1;
    for (var k = 1; k <= o.length; k++) {
      var s = o[(i + k + o.length) % o.length];
      if (s !== from && L.indexOf(s) < 0) return s;
    }
    return null;
  }
  if (typeof module !== 'undefined') module.exports = { toggle: toggle, get: get, count: count, next: next, order: order, total: function () { return D.f.length; } };
  if (typeof document === 'undefined') return;

  var C = {
    card: 'border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:16px;padding:18px;display:grid;gap:10px;margin-top:16px',
    mut: 'font-size:13px;line-height:1.5;color:hsl(var(--muted-foreground));margin:0',
    pri: 'background:hsl(var(--primary));color:hsl(var(--primary-foreground));border:0',
    sec: 'background:hsl(var(--muted));color:hsl(var(--foreground));border:1px solid hsl(var(--border))'
  };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function btn(attr, t, st) { return '<button ' + attr + ' style="' + st + ';border-radius:12px;padding:12px 16px;font-weight:700;font-size:14px;min-height:44px;cursor:pointer">' + t + '</button>'; }
  function link(s) { return '<a href="/library/' + s + '" data-go="/library/' + s + '" style="color:hsl(var(--primary));font-weight:700;text-decoration:none">' + esc(NAMES[s]) + '</a>'; }

  function trailHtml() {
    var L = get(), n = count(), t = D.f.length, nx = next(null), pct = Math.round(n / t * 100);
    var h = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><strong style="font-size:15px">Trilha do iniciante</strong><span style="' + C.mut + '">' + n + ' de ' + t + ' aprendidos</span></div>' +
      '<div style="height:8px;border-radius:99px;background:hsl(var(--muted));overflow:hidden"><div style="height:100%;width:' + pct + '%;background:hsl(var(--primary))"></div></div>' +
      '<p style="' + C.mut + '">' + (nx ? 'Próximo passo: ' + link(nx) : 'Trilha completa! Continue praticando com as combinações.') + '</p>' +
      '<details><summary style="cursor:pointer;font-weight:700;font-size:13px;padding:6px 0">Ver a trilha completa</summary>';
    D.trail.forEach(function (st, i) {
      var done = st[1].filter(function (s) { return L.indexOf(s) >= 0; }).length;
      h += '<div style="margin-top:10px"><div style="font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:hsl(var(--primary))">Etapa ' + (i + 1) + ' · ' + esc(st[0]) + ' (' + done + '/' + st[1].length + ')</div>';
      st[1].forEach(function (s) { h += '<div style="font-size:14px;padding:4px 0">' + (L.indexOf(s) >= 0 ? '✓ ' : '○ ') + link(s) + '</div>'; });
      h += '</div>';
    });
    return h + '</details>';
  }

  function mount() {
    var p = location.pathname;
    if (p === '/library') {
      var a = document.querySelector('a[href="/study"]');
      if (!a) return;
      var box = document.getElementById('bh-trail');
      if (!box) {
        box = document.createElement('section'); box.id = 'bh-trail'; box.style.cssText = C.card;
        a.parentNode.insertBefore(box, a.nextSibling);
      }
      var sig = get().join(',');
      if (box.getAttribute('data-sig') !== sig) {
        var d0 = box.querySelector('details'), open = d0 && d0.open;
        box.innerHTML = trailHtml(); box.setAttribute('data-sig', sig);
        if (open) box.querySelector('details').open = true;
      }
      if (!document.getElementById('bh-mapa')) {
        var mc = document.createElement('section'); mc.id = 'bh-mapa'; mc.style.cssText = C.card;
        mc.innerHTML = '<strong style="font-size:15px">Mapa de alvos</strong><p style="' + C.mut + '">Veja no boneco onde cada golpe acerta: rosto, queixo, mandíbula, costelas e plexo solar.</p>' + btn('data-act="mapa"', 'Abrir o mapa', C.sec);
        box.parentNode.insertBefore(mc, box.nextSibling);
      }
    }
    var m = p.match(/^\/library\/([^\/?#]+)$/);
    if (m) {
      var slug = decodeURIComponent(m[1]), fr = document.querySelector('iframe[title^="Demonstração 3D"]'), sec = fr && fr.closest('section');
      var el = document.getElementById('bh-learn');
      if (sec && NAMES[slug] && (!el || el.getAttribute('data-slug') !== slug || el.getAttribute('data-sig') !== String(has(slug)))) {
        if (el) el.remove();
        el = document.createElement('div'); el.id = 'bh-learn'; el.setAttribute('data-slug', slug); el.setAttribute('data-sig', String(has(slug)));
        el.style.cssText = 'display:grid;gap:8px;margin:16px 0';
        var nx = next(slug);
        el.innerHTML = btn('data-act="learn"', has(slug) ? '✓ Aprendido (toque para desmarcar)' : 'Marcar como aprendido', has(slug) ? C.sec : C.pri) +
          (has(slug) && nx ? '<p style="' + C.mut + '">Próximo da trilha: ' + link(nx) + ' →</p>' : '');
        sec.parentNode.insertBefore(el, sec.nextSibling);
      }
    } else { var old = document.getElementById('bh-learn'); if (old) old.remove(); }
  }

  function openMapa() {
    if (document.getElementById('bh-mapa-ov')) return;
    var cs = getComputedStyle(document.documentElement);
    var c = encodeURIComponent(['card', 'muted', 'foreground', 'muted-foreground', 'border', 'primary'].map(function (k) { return cs.getPropertyValue('--' + k).trim(); }).join('|'));
    var ov = document.createElement('div'); ov.id = 'bh-mapa-ov';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:hsl(var(--background));display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px)';
    var bar = document.createElement('button'); bar.textContent = '← Voltar';
    bar.style.cssText = 'flex:none;align-self:flex-start;margin:10px 12px 4px;padding:10px 16px;border-radius:999px;border:1px solid hsl(var(--border));background:hsl(var(--muted));color:hsl(var(--foreground));font:700 14px system-ui,sans-serif';
    bar.onclick = function () { ov.remove(); };
    var f = document.createElement('iframe'); f.title = 'Mapa de alvos';
    f.src = '/fundamentos-3d.html?solo=1&mapa=1&c=' + c;
    f.style.cssText = 'flex:1;width:100%;border:0;background:transparent';
    ov.appendChild(bar); ov.appendChild(f); document.body.appendChild(ov);
  }
  document.addEventListener('click', function (e) {
    var g = e.target.closest && e.target.closest('[data-go]');
    if (g) { e.preventDefault(); history.pushState(null, '', g.getAttribute('data-go')); window.dispatchEvent(new PopStateEvent('popstate')); return; }
    var b = e.target.closest && e.target.closest('[data-act]');
    if (!b) return;
    var a = b.getAttribute('data-act');
    if (a === 'learn') { var m = location.pathname.match(/^\/library\/([^\/?#]+)$/); if (m) { toggle(decodeURIComponent(m[1])); mount(); } }
    if (a === 'mapa') openMapa();
  });
  window.addEventListener('popstate', function () { var o = document.getElementById('bh-mapa-ov'); if (o) o.remove(); });
  setInterval(mount, 500);
})();
