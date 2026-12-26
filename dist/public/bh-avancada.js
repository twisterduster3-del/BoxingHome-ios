/* Boxing Home — aviso "Avançada" nas guardas que pedem a base antes. Não bloqueia nada. Criado por Duarte. */
(function () {
  'use strict';
  var ADV = { 'philly-shell': 1, 'peek-a-boo': 1, 'guarda-baixa': 1, 'guarda-cruzada': 1 };
  function evo() { try { return JSON.parse(localStorage.getItem('boxing-home:evolution') || '{}') || {}; } catch (e) { return {}; } }
  function info() {
    var e = evo(), n = Number((e.skillCounts || {}).guarda) || 0;
    return { done: (e.mastered || []).indexOf('guarda') >= 0, n: Math.min(5, n) };
  }
  function banner(s, st) {
    if (!ADV[s]) return '';
    if (st.done) {
      return '<strong style="letter-spacing:.08em">AVANÇADA</strong> Você já dominou a guarda estável, então pode treinar esta com mais segurança.';
    }
    return '<strong style="letter-spacing:.08em">AVANÇADA</strong> Você pode estudar esta guarda agora, mas ela rende mais depois de dominar a guarda básica. ' +
      'Guarda estável: ' + st.n + ' de 5 práticas · <a href="/library/guarda-alta" data-go="/library/guarda-alta" style="color:hsl(var(--primary));font-weight:700;text-decoration:none">Ver Guarda alta</a>';
  }
  if (typeof module !== 'undefined') module.exports = { banner: banner };
  if (typeof document === 'undefined') return;

  function slug() { var m = location.pathname.match(/^\/library\/([^\/?#]+)$/); return m ? decodeURIComponent(m[1]) : ''; }
  function mount() {
    var s = slug(), el = document.getElementById('bh-adv');
    if (!ADV[s]) { if (el) el.remove(); return; }
    var fr = document.querySelector('iframe[title^="Demonstração 3D"]'), sec = fr && fr.closest('section');
    if (!sec) return;
    var st = info(), sig = s + '|' + st.done + '|' + st.n;
    if (el && el.getAttribute('data-sig') === sig) return;
    if (el) el.remove();
    el = document.createElement('aside');
    el.id = 'bh-adv'; el.setAttribute('data-sig', sig);
    el.style.cssText = 'margin:0 0 16px;padding:14px 16px;border-radius:16px;border:1px solid hsl(var(--primary) / .45);background:hsl(var(--primary) / .1);font-size:13px;line-height:1.55';
    el.innerHTML = banner(s, st);
    sec.parentNode.insertBefore(el, sec);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-go]');
    if (a) { e.preventDefault(); history.pushState(null, '', a.getAttribute('data-go')); window.dispatchEvent(new PopStateEvent('popstate')); }
  });
  setInterval(mount, 500);
})();
