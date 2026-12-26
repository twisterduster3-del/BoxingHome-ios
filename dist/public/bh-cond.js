/* Boxing Home — aba Condicionamento. Criado por Duarte. */
(function () {
  'use strict';
  var st = document.createElement('style');
  st.textContent = '#bhc-launcher{display:none!important}';
  (document.head || document.documentElement).appendChild(st);
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  var N = -1, opened = false;
  function count() {
    if (N !== -1) return; N = -2;
    fetch('/boxing-home-catalog.json').then(function (r) { return r.json(); })
      .then(function (d) { N = d.groups.reduce(function (t, g) { return t + g.items.length; }, 0); })
      .catch(function () { N = 0; });
  }
  function openCatalog() { var l = document.getElementById('bhc-launcher'); if (l && l.getAttribute('aria-expanded') !== 'true') l.click(); }
  window.BHCond = { open: openCatalog };
  function stats() {
    var h = (jget('boxing-home:progress', {}).history || []).filter(function (e) { return e && (e.type === 'condicionamento' || e.type === 'forca'); });
    var m = 0, x = 0; h.forEach(function (e) { m += Number(e.minutes) || 0; x += Number(e.xp) || 0; });
    return { n: h.length, min: m, xp: x };
  }
  var CARD = 'border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:16px;padding:16px';
  var MUT = 'font-size:13px;line-height:1.5;color:hsl(var(--muted-foreground));margin:0';
  function getRoot() {
    var r = document.getElementById('bh-cond-root'); if (r) return r;
    var m = document.querySelector('main'); if (!m) return null;
    r = document.createElement('div'); r.id = 'bh-cond-root'; r.setAttribute('data-fallback', '1');
    r.style.cssText = 'max-width:1050px;margin:0 auto;padding:28px 20px 20px'; m.insertBefore(r, m.firstChild); return r;
  }
  function mount() {
    if (location.pathname !== '/condicionamento') {
      opened = false; var fb = document.getElementById('bh-cond-root'); if (fb && fb.getAttribute('data-fallback')) fb.remove(); return;
    }
    var root = getRoot(); if (!root) return;
    count();
    var s = stats(), comb = jget('boxing-home:combined-session', null), sig = [N, s.n, s.min, !!comb].join('|');
    if (root.getAttribute('data-sig') !== sig || !root.firstElementChild) {
      root.setAttribute('data-sig', sig);
      var stat = function (v, l) { return '<div style="' + CARD + '"><div style="font-size:26px;font-weight:900;line-height:1">' + v + '</div><p style="' + MUT + ';margin-top:4px">' + l + '</p></div>'; };
      root.innerHTML = '<div style="display:grid;gap:14px"><div><span style="font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:hsl(var(--primary));font-weight:700">CONDICIONAMENTO FÍSICO</span>' +
        '<h1 class="font-display" style="margin:8px 0 8px;font-size:clamp(46px,13vw,76px);line-height:.92;font-weight:900;text-transform:uppercase;letter-spacing:-.01em;color:hsl(var(--foreground))">TREINO FÍSICO<br><span style="color:hsl(var(--primary))">PARA O BOXE.</span></h1><p style="' + MUT + '">Catálogo de exercícios, treinos personalizados e sessão combinada com o boxe.</p></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px">' + stat(N > 0 ? N : '…', 'movimentos no catálogo') + stat(s.n, 'treinos feitos') + stat(s.min, 'minutos') + '</div>' +
        '<button data-bh-cond-open style="border:0;border-radius:14px;padding:16px;font-weight:800;font-size:15px;background:hsl(var(--primary));color:hsl(var(--primary-foreground));cursor:pointer;min-height:52px">' + (comb ? 'Continuar sessão combinada' : 'Abrir catálogo e treinos personalizados') + '</button>' +
        '<div style="' + CARD + ';display:grid;gap:8px"><strong style="font-size:14px">Como o XP funciona</strong>' +
        '<p style="' + MUT + '"><b>Só condicionamento:</b> toque em “Finalizar sessão” e você recebe somente o XP do condicionamento.</p>' +
        '<p style="' + MUT + '"><b>Condicionamento + boxe:</b> inicie a sessão combinada, faça o condicionamento, depois o treino de boxe. Você recebe o XP das duas atividades e 50 XP de bônus por concluir as duas.</p>' +
        '<p style="' + MUT + '">Cada atividade é registrada uma única vez, mesmo que você toque várias vezes no botão.</p></div></div>';
    }
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-bh-cond-open]')) openCatalog(); });
  var lastNavPath = '';
  function keepActiveTabVisible() {
    if (location.pathname === lastNavPath) return; lastNavPath = location.pathname;
    var nav = document.querySelector('nav[aria-label="Navegação mobile"]'); if (!nav) return;
    var on = nav.querySelector('a.text-primary'); if (on && on.scrollIntoView) on.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }
  setInterval(function () { try { mount(); keepActiveTabVisible(); } catch (e) {} }, 500);
})();
