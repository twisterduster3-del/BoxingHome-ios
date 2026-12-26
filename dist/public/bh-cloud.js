/* Boxing Home — conta e backup na nuvem (Supabase). Criado por Duarte. */
(function () {
  'use strict';
  var CFG = { url: '__SUPABASE_URL__', key: '__SUPABASE_KEY__' };
  var K_SES = 'bh-cloud:session', K_CFG = 'bh-cloud:config', K_AUTO = 'bh-cloud:auto', K_LAST = 'bh-cloud:last';
  var SKIP = /^boxing-home:(backup-snapshots|backup-cloud)$/;

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) {}
  }
  function cfg() {
    var c = {};
    try { c = JSON.parse(ls(K_CFG) || '{}'); } catch (e) {}
    var u = CFG.url.indexOf('__') === 0 ? (c.url || '') : CFG.url;
    var k = CFG.key.indexOf('__') === 0 ? (c.key || '') : CFG.key;
    return { url: u.replace(/\/+$/, ''), key: k };
  }
  function ses() { try { return JSON.parse(ls(K_SES) || 'null'); } catch (e) { return null; } }
  function tr(m) {
    m = String(m || '');
    if (/Invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
    if (/already registered|already been registered/i.test(m)) return 'Esse e-mail já tem conta. Use "Entrar".';
    if (/not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar.';
    if (/at least 6/i.test(m)) return 'A senha precisa de pelo menos 6 caracteres.';
    if (/valid email|invalid.*email/i.test(m)) return 'Digite um e-mail válido.';
    if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
    if (/failed to fetch|networkerror|load failed/i.test(m)) return 'Sem conexão com a internet.';
    return m;
  }

  async function api(path, opt, tok) {
    var c = cfg();
    if (!c.url || !c.key) throw new Error('Nuvem não configurada.');
    var h = Object.assign({ apikey: c.key, 'Content-Type': 'application/json' }, (opt && opt.headers) || {});
    if (tok) h.Authorization = 'Bearer ' + tok;
    var r = await fetch(c.url + path, Object.assign({}, opt, { headers: h }));
    var t = await r.text(), j = null;
    try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok) throw new Error((j && (j.msg || j.error_description || j.message || j.error)) || ('Erro ' + r.status));
    return j;
  }
  function save(j, old) {
    var s = {
      at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 60000,
      uid: (j.user && j.user.id) || (old && old.uid), email: (j.user && j.user.email) || (old && old.email)
    };
    ls(K_SES, JSON.stringify(s));
    return s;
  }
  async function token() {
    var s = ses();
    if (!s) throw new Error('Entre na sua conta.');
    if (Date.now() < s.exp) return s;
    return save(await api('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.rt }) }), s);
  }
  async function signIn(e, p) { return save(await api('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: e, password: p }) })); }
  async function signUp(e, p) {
    var j = await api('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: e, password: p }) });
    return j && j.access_token ? save(j) : null;
  }
  async function recover(e) { await api('/auth/v1/recover', { method: 'POST', body: JSON.stringify({ email: e }) }); }

  function collect() {
    var d = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf('boxing-home:') === 0 && !SKIP.test(k)) d[k] = localStorage.getItem(k);
    }
    return { app: 'boxing-home', v: 1, at: new Date().toISOString(), keys: d };
  }
  function score(o) {
    try { return Number(JSON.parse((o && o.keys && o.keys['boxing-home:progress']) || '{}').xp) || 0; } catch (e) { return 0; }
  }
  function restore(o) {
    if (!o || o.app !== 'boxing-home' || !o.keys) throw new Error('Backup inválido.');
    Object.keys(o.keys).forEach(function (k) {
      if (k.indexOf('boxing-home:') === 0 && !SKIP.test(k)) localStorage.setItem(k, o.keys[k]);
    });
  }
  async function push() {
    var s = await token(), d = collect();
    await api('/rest/v1/backups?on_conflict=user_id', {
      method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: s.uid, data: d, updated_at: d.at })
    }, s.at);
    ls(K_LAST, d.at);
    return d.at;
  }
  async function pull() {
    var s = await token();
    var r = await api('/rest/v1/backups?select=data,updated_at&limit=1', { method: 'GET' }, s.at);
    return (r && r[0]) || null;
  }

  var tm = null;
  function sched() {
    if (!ses() || ls(K_AUTO) === '0') return;
    clearTimeout(tm);
    tm = setTimeout(function () { push().catch(function () {}); }, 15000);
  }
  if (typeof Storage !== 'undefined') {
    var _set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k) {
      _set.apply(this, arguments);
      if (k === 'boxing-home:progress') sched();
    };
  }

  /* ---------- interface (Configurações) ---------- */
  function ui() {
    var busy = false;
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    var P = 'font-size:13px;line-height:1.5;color:hsl(var(--muted-foreground));margin:0';
    var IN = 'width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid hsl(var(--border));background:hsl(var(--background));color:hsl(var(--foreground));font-size:16px';
    function p(t) { return '<p style="' + P + '">' + t + '</p>'; }
    function inp(id, type, ph) { return '<input id="' + id + '" type="' + type + '" placeholder="' + ph + '" autocomplete="off" autocapitalize="off" style="' + IN + '">'; }
    function btn(a, t, main, link) {
      var st = link ? 'background:none;border:0;color:hsl(var(--primary));font-weight:600;padding:6px 0;text-align:left'
        : main ? 'background:hsl(var(--primary));color:hsl(var(--primary-foreground));border:0'
          : 'background:hsl(var(--muted));color:hsl(var(--foreground));border:1px solid hsl(var(--border))';
      return '<button data-a="' + a + '" style="' + st + ';border-radius:12px;padding:12px 16px;font-weight:700;font-size:14px;cursor:pointer;' + (link ? '' : 'flex:1;min-height:44px') + '">' + t + '</button>';
    }
    function row(h) { return '<div style="display:flex;gap:8px">' + h + '</div>'; }

    function draw(box, msg) {
      var c = cfg(), s = ses(), h = '<strong style="font-size:14px">Conta e backup na nuvem</strong>';
      if (!c.url || !c.key) {
        h += p('Para usar a nuvem, cole os dados do seu projeto Supabase (Project URL e anon key).') +
          inp('bhc-url', 'url', 'https://xxxx.supabase.co') + inp('bhc-key', 'text', 'Chave pública (anon key)') + btn('cfg', 'Salvar configuração', 1);
      } else if (!s) {
        h += p('Entre para guardar seu progresso e recuperá-lo em outro aparelho ou depois de reinstalar o app.') +
          inp('bhc-em', 'email', 'E-mail') + inp('bhc-pw', 'password', 'Senha (mínimo 6 caracteres)') +
          row(btn('in', 'Entrar', 1) + btn('up', 'Criar conta')) + btn('fg', 'Esqueci a senha', 0, 1);
      } else {
        var l = ls(K_LAST);
        h += p('Conectado como <b style="color:hsl(var(--foreground))">' + esc(s.email) + '</b>') +
          p(l ? 'Último backup: ' + esc(new Date(l).toLocaleString('pt-BR')) : 'Ainda não há backup salvo deste aparelho.') +
          row(btn('sv', 'Salvar agora', 1) + btn('rs', 'Restaurar')) +
          '<label style="' + P + ';display:flex;gap:8px;align-items:center"><input type="checkbox" id="bhc-auto" ' + (ls(K_AUTO) === '0' ? '' : 'checked') + '> Salvar automaticamente depois de cada treino</label>' +
          btn('out', 'Sair da conta', 0, 1);
      }
      h += '<div id="bhc-msg" role="status" style="' + P + ';min-height:18px;color:hsl(var(--foreground))">' + esc(msg || '') + '</div>';
      box.innerHTML = h;
    }
    function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
    async function afterLogin(box) {
      var r = await pull(), mine = collect();
      if (r && score(r.data) > score(mine) &&
        confirm('Encontrei na nuvem um backup com mais progresso (' + score(r.data) + ' XP contra ' + score(mine) + ' XP neste aparelho). Restaurar?')) {
        restore(r.data); location.reload(); return;
      }
      await push(); draw(box, 'Pronto! Seu progresso está salvo na nuvem.');
    }
    async function act(box, a) {
      if (busy) return;
      busy = true;
      try {
        if (a === 'cfg') {
          var u = val('bhc-url'), k = val('bhc-key');
          if (!/^https:\/\/.+/.test(u) || k.length < 20) throw new Error('Confira a URL (começa com https://) e a chave.');
          ls(K_CFG, JSON.stringify({ url: u, key: k })); draw(box, 'Configuração salva.');
        } else if (a === 'in' || a === 'up') {
          var e = val('bhc-em'), pw = document.getElementById('bhc-pw').value;
          if (!e || !pw) throw new Error('Preencha e-mail e senha.');
          if (a === 'in') { await signIn(e, pw); await afterLogin(box); }
          else if (await signUp(e, pw)) await afterLogin(box);
          else draw(box, 'Conta criada! Abra o e-mail que enviamos, confirme e depois toque em "Entrar".');
        } else if (a === 'fg') {
          var e2 = val('bhc-em'); if (!e2) throw new Error('Digite seu e-mail acima primeiro.');
          await recover(e2); draw(box, 'Enviamos um e-mail para você redefinir a senha.');
        } else if (a === 'sv') { await push(); draw(box, 'Backup salvo agora.'); }
        else if (a === 'rs') {
          var r = await pull();
          if (!r) draw(box, 'Ainda não existe backup na nuvem.');
          else if (confirm('Substituir o progresso deste aparelho pelo backup da nuvem (' + score(r.data) + ' XP)?')) { restore(r.data); location.reload(); }
        } else if (a === 'out') { ls(K_SES, null); draw(box, 'Você saiu da conta.'); }
      } catch (err) { var m = document.getElementById('bhc-msg'); if (m) m.textContent = tr(err.message); }
      busy = false;
    }
    function mount() {
      if (location.pathname !== '/settings' || document.getElementById('bh-cloud')) return;
      var a = document.querySelector('[data-testid="section-about"]');
      if (!a || !a.parentNode) return;
      var box = document.createElement('section');
      box.id = 'bh-cloud';
      box.style.cssText = 'margin-top:32px;border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:16px;padding:20px;display:grid;gap:12px';
      a.parentNode.insertBefore(box, a);
      draw(box);
      box.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-a]'); if (b) act(box, b.getAttribute('data-a')); });
      box.addEventListener('change', function (ev) { if (ev.target.id === 'bhc-auto') ls(K_AUTO, ev.target.checked ? '1' : '0'); });
    }
    setInterval(mount, 500);
  }

  if (typeof document !== 'undefined') ui();
  if (typeof module !== 'undefined') module.exports = { signIn: signIn, signUp: signUp, recover: recover, push: push, pull: pull, collect: collect, restore: restore, score: score, ses: ses, tr: tr };
})();
