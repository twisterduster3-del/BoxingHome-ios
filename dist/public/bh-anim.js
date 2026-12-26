/* Boxing Home — animações 2D de execução (vista lateral) dos exercícios avançados. Criado por Duarte. */
(function (root) {
  'use strict';
  var T = 0.55, UA = 0.30, FA = 0.28, TH = 0.43, SH = 0.43, NECK = 0.07, HR = 0.1, R2D = Math.PI / 180;
  var PAL = { bg: '#0c1322', floor: '#243049', near: '#2f7bff', far: '#1f4d99', body: '#e8ecf4', prop: '#93a0b8', text: '#93a0b8', accent: '#4d8dff' };

  function ik(a, t, l1, l2, bend) {
    var dx = t[0] - a[0], dy = t[1] - a[1], d = Math.sqrt(dx * dx + dy * dy) || 1e-6, mx = l1 + l2 - 0.002, mn = Math.abs(l1 - l2) + 0.002, dd = Math.min(mx, Math.max(mn, d));
    var base = Math.atan2(dy, dx), c = (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd); c = Math.max(-1, Math.min(1, c));
    var ang = Math.acos(c), ex = a[0] + l1 * Math.cos(base + bend * ang), ey = a[1] + l1 * Math.sin(base + bend * ang);
    return { mid: [ex, ey], end: [a[0] + dd * Math.cos(base), a[1] + dd * Math.sin(base)] };
  }
  var D = { hip: [0, 0.9], tor: 0, hd: 0, handN: [0.1, 0.5], handF: [0.1, 0.5], footN: [0.05, 0], footF: [-0.05, 0], fa: 0, kb: 1, eb: -1 };
  function P(o) { var r = {}, k; for (k in D) r[k] = D[k]; for (k in o) r[k] = o[k]; return r; }
  function mixv(a, b, u) { return Array.isArray(a) ? a.map(function (x, i) { return x + (b[i] - x) * u; }) : a + (b - a) * u; }
  function mixp(a, b, u) { var r = {}; for (var k in a) r[k] = (k === 'kb' || k === 'eb') ? a[k] : mixv(a[k], b[k], u); return r; }
  function ease(u) { return u * u * (3 - 2 * u); }

  /* ---- construtores de postura ---- */
  function plank(th, o) {            // corpo em linha reta, dedos dos pés no chão (ou apoio elevado)
    o = o || {}; var ay = (o.bench || 0) + 0.12, rad = th * R2D, c = Math.cos(rad), s = Math.sin(rad);
    var A = [0, ay], hip = [A[0] + (TH + SH) * c, A[1] + (TH + SH) * s], sh = [hip[0] + T * c, hip[1] + T * s], hx = o.hx != null ? o.hx : sh[0];
    if (o.pike) { hip = [A[0] + o.pike[0], A[1] + o.pike[1]]; sh = [o.pike[2], o.pike[3]]; }
    var tor = Math.atan2(sh[0] - hip[0], sh[1] - hip[1]) / R2D;
    return P({ hip: hip, tor: tor, hd: o.hd != null ? o.hd : -12, handN: [hx, o.hy || 0], handF: o.handF || [hx - 0.05, o.hy || 0], footN: A, footF: [A[0] + 0.03, A[1]], fa: -75, kb: 1 });
  }
  function hang(sx, sy, tor, o) {      // pendurado na barra: ombro em (sx, sy)
    o = o || {}; var hip = [sx - T * Math.sin(tor * R2D), sy - T * Math.cos(tor * R2D)], lag = o.legBack || 0;
    return P({ hip: hip, tor: tor, hd: o.hd || 0, handN: o.hand, handF: o.handF || o.hand, footN: [hip[0] + 0.05 - lag, hip[1] - 0.84 + (lag ? 0.1 : 0)], footF: [hip[0] - 0.03 - lag, hip[1] - 0.84 + (lag ? 0.1 : 0)], fa: -40, kb: 1 });
  }
  function stand(h, tor, o) {          // em pé / agachado: pés no chão, quadril em (x,h)
    o = o || {}; var hx = o.hx || 0.05;
    return P({ hip: [hx, h], tor: tor, hd: o.hd || 0, handN: o.handN || [hx + 0.35, h + 0.45], handF: o.handF || [hx + 0.3, h + 0.4], footN: o.footN || [0.12, 0.07], footF: o.footF || [0.12, 0.07], fa: 0, kb: 1 });
  }

  var S = {};   // cenas: view (x0, yTop), props, keyframes [dur, pose, legenda]
  function scene(slug, view, props, kfs) { S[slug] = { view: view, props: props || {}, kfs: kfs }; }
  var IN = 'Posição inicial', DN = 'Descida controlada', UP = 'Subida', FN = 'Posição final', RT = 'Retorno à posição inicial';

  /* EMPURRAR */
  var V_PUSH = { x0: -0.35, x1: 1.95, y1: 1.45 };
  function pushScene(slug, top, bot, caps, extra) {
    scene(slug, V_PUSH, extra || {}, [[0.9, top, caps[0]], [1.6, bot, caps[1]], [0.6, bot, caps[2]], [1.4, top, caps[3]]]);
  }
  (function () {
    var t = plank(22, {}), hx = t.handN[0];
    pushScene('x2d-flexao-um-braco', Object.assign(plank(22, { hx: hx }), { handF: [-0.15, 0.58] }), Object.assign(plank(3, { hx: hx }), { handF: [-0.15, 0.2] }), [IN + ': mão livre atrás das costas', 'Desça sem girar o tronco', 'Cotovelo junto ao corpo', 'Empurre o chão e volte']);
    pushScene('x2d-flexao-diamante', plank(22, { hx: hx }), plank(3, { hx: hx }), [IN + ': mãos juntas sob o peito', 'Desça com os cotovelos junto às costelas', 'Peito perto das mãos', 'Empurre o chão até estender']);
    pushScene('x2d-flexao-arqueiro', plank(22, { hx: hx }), Object.assign(plank(4, { hx: hx }), { handF: [hx + 0.05, 0.0] }), [IN + ': mãos bem afastadas', 'Desça sobre um braço; o outro estende ao lado', 'Segure a posição embaixo', 'Empurre e alterne o lado']);
    var pp = plank(12, { hx: 1.05 });
    pushScene('x2d-flexao-pseudo-planche', Object.assign(plank(14, { hx: 0.95 }), { hd: -8 }), Object.assign(plank(1, { hx: 0.95 }), { hd: -8 }), [IN + ': mãos ao lado do quadril, ombros à frente', 'Desça mantendo o corpo rígido', 'Cotovelos junto ao tronco', 'Empurre e volte']);
    var dt = plank(8, { bench: 0.4, hx: 1.2 }), db = plank(-8, { bench: 0.4, hx: 1.2 });
    pushScene('x2d-flexao-declinada', dt, db, [IN + ': pés no apoio elevado', 'Desça com o corpo em linha reta', 'Peito perto do chão', 'Empurre até estender'], { bench: { x0: -0.25, x1: 0.2, y: 0.4 } });
  })();

  /* INFERIORES */
  var V_LEG = { x0: -1.25, x1: 1.85, y1: 1.9 };
  function squatPose(h, tor, hx, o) { o = o || {}; return stand(h, tor, Object.assign({ hx: hx, footN: [0.0, 0.07] }, o)); }
  (function () {
    scene('x2d-pistol', V_LEG, {}, [[0.9, P({ hip: [-0.05, 0.9], tor: 3, handN: [0.45, 1.2], handF: [0.4, 1.2], footN: [0.0, 0.07], footF: [0.55, 0.12] }), IN + ': em uma perna, a outra à frente'], [1.8, P({ hip: [-0.3, 0.3], tor: 40, handN: [0.45, 0.8], handF: [0.4, 0.8], footN: [0.0, 0.07], footF: [0.62, 0.16] }), 'Desça controlando o equilíbrio'], [0.6, P({ hip: [-0.3, 0.3], tor: 40, handN: [0.45, 0.8], handF: [0.4, 0.8], footN: [0.0, 0.07], footF: [0.62, 0.16] }), 'Posição mais baixa'], [1.6, P({ hip: [-0.05, 0.9], tor: 3, handN: [0.45, 1.2], handF: [0.4, 1.2], footN: [0.0, 0.07], footF: [0.55, 0.12] }), 'Empurre o chão e volte']]);
    scene('x2d-shrimp', V_LEG, {}, [[0.9, P({ hip: [0.0, 0.88], tor: 5, handN: [0.3, 0.9], handF: [-0.45, 0.4], footN: [0.0, 0.07], footF: [-0.35, 0.55] }), IN + ': segure o pé de trás'], [1.8, P({ hip: [-0.1, 0.3], tor: 25, handN: [0.3, 0.6], handF: [-0.4, 0.12], footN: [0.0, 0.07], footF: [-0.4, 0.1] }), 'Desça até o joelho de trás quase tocar o chão'], [0.6, P({ hip: [-0.1, 0.3], tor: 25, handN: [0.3, 0.6], handF: [-0.4, 0.12], footN: [0.0, 0.07], footF: [-0.4, 0.1] }), 'Segure um instante'], [1.6, P({ hip: [0.0, 0.88], tor: 5, handN: [0.3, 0.9], handF: [-0.45, 0.4], footN: [0.0, 0.07], footF: [-0.35, 0.55] }), 'Suba empurrando o chão']]);
    scene('x2d-bulgaro', V_LEG, { bench: { x0: -0.95, x1: -0.55, y: 0.45 } }, [[0.9, P({ hip: [0.15, 0.95], tor: 5, handN: [0.2, 0.7], handF: [0.15, 0.7], footN: [0.45, 0.07], footF: [-0.62, 0.52] }), IN + ': pé de trás no apoio'], [1.8, P({ hip: [0.15, 0.55], tor: 12, handN: [0.2, 0.5], handF: [0.15, 0.5], footN: [0.45, 0.07], footF: [-0.62, 0.52] }), 'Desça na vertical, joelho alinhado ao pé'], [0.6, P({ hip: [0.15, 0.55], tor: 12, handN: [0.2, 0.5], handF: [0.15, 0.5], footN: [0.45, 0.07], footF: [-0.62, 0.52] }), 'Posição mais baixa'], [1.6, P({ hip: [0.15, 0.95], tor: 5, handN: [0.2, 0.7], handF: [0.15, 0.7], footN: [0.45, 0.07], footF: [-0.62, 0.52] }), 'Empurre o pé da frente e suba']]);
    function nordic(tor, hx, hy) { var kn = [0.0, 0.0]; return P({ hip: [hx, hy], tor: tor, hd: 0, handN: [hx + 0.5, 0.0 + 0.0], handF: [hx + 0.45, 0.0], footN: [-0.35, 0.1], footF: [-0.4, 0.1], fa: 70, kb: 1 }); }
    scene('x2d-nordic', V_LEG, {}, [[0.9, P({ hip: [0.0, 0.43], tor: 0, hd: 0, handN: [0.5, 0.9], handF: [0.45, 0.9], footN: [-0.3, 0.1], footF: [-0.35, 0.1], fa: 80 }), IN + ': ajoelhado, pés presos'], [2.4, P({ hip: [0.45, 0.33], tor: 70, hd: 0, handN: [0.95, 0.12], handF: [0.9, 0.12], footN: [-0.3, 0.1], footF: [-0.35, 0.1], fa: 80 }), 'Incline à frente o mais devagar possível'], [0.6, P({ hip: [0.45, 0.33], tor: 70, handN: [0.95, 0.12], handF: [0.9, 0.12], footN: [-0.3, 0.1], footF: [-0.35, 0.1], fa: 80 }), 'Apoie as mãos no chão'], [1.4, P({ hip: [0.0, 0.43], tor: 0, handN: [0.5, 0.9], handF: [0.45, 0.9], footN: [-0.3, 0.1], footF: [-0.35, 0.1], fa: 80 }), 'Volte com os posteriores e as mãos']]);
    scene('x2d-skater-squat', V_LEG, {}, [[0.9, P({ hip: [0.0, 0.92], tor: 6, handN: [0.35, 1.1], handF: [0.3, 1.1], footN: [0.0, 0.07], footF: [-0.4, 0.45] }), IN + ': em uma perna, a outra atrás'], [1.8, P({ hip: [-0.1, 0.4], tor: 38, handN: [0.45, 0.8], handF: [0.4, 0.8], footN: [0.0, 0.07], footF: [-0.45, 0.14] }), 'Desça até o joelho de trás quase tocar o chão'], [0.6, P({ hip: [-0.1, 0.4], tor: 38, handN: [0.45, 0.8], handF: [0.4, 0.8], footN: [0.0, 0.07], footF: [-0.45, 0.14] }), 'Posição mais baixa'], [1.6, P({ hip: [0.0, 0.92], tor: 6, handN: [0.35, 1.1], handF: [0.3, 1.1], footN: [0.0, 0.07], footF: [-0.4, 0.45] }), 'Suba empurrando o chão']]);
  })();

  (function () {
    var st = P({ hip: [0.05, 0.9], tor: 3, handN: [0.4, 1.1], handF: [0.35, 1.1], footN: [0.1, 0.07], footF: [0.0, 0.07] });
    var lo = P({ hip: [0.34, 0.52], tor: 4, handN: [0.65, 1.0], handF: [0.6, 1.0], footN: [0.78, 0.07], footF: [-0.3, 0.14] });
    scene('x2d-afundo', V_LEG, {}, [[0.9, st, IN + ': em pé, pés na largura do quadril'], [1.7, lo, 'Passo à frente e desça com o tronco ereto'], [0.6, lo, 'Joelhos a cerca de 90°'], [1.5, st, 'Empurre o chão com o pé da frente e volte']]);
  })();

  /* PUXAR */
  var V_PULL = { x0: -1.95, x1: 1.95, y1: 2.45 };
  (function () {
    var xb = 0.0, yb = 2.05, bar = { x: xb, y: yb };
    function top(o) { o = o || {}; var sx = xb - 0.2, sy = yb - 0.12; return hang(sx, sy, -10, { hand: [xb, yb], handF: o.handF || [xb, yb], legBack: 0.18, hd: 8 }); }
    function bottom(o) { o = o || {}; return hang(xb - 0.04, yb - 0.58, 2, { hand: [xb, yb], handF: o.handF || [xb, yb] }); }
    function pull(slug, caps, o) { scene(slug, V_PULL, { bar: bar }, [[0.9, bottom(o && o.b), caps[0]], [1.6, top(o && o.t), caps[1]], [0.6, top(o && o.t), caps[2]], [1.6, bottom(o && o.b), caps[3]]]); }
    pull('x2d-barra-um-braco-assistida', [IN + ': uma mão na barra, a outra no pulso', 'Puxe com a mão principal; a outra só ajuda', 'Queixo acima da barra', 'Desça devagar'], { b: { handF: [xb - 0.15, yb - 0.45] }, t: { handF: [xb - 0.3, yb - 0.35] } });
    pull('x2d-archer-pullup', [IN + ': mãos bem afastadas', 'Puxe em direção a uma mão; o outro braço estende', 'Segure no alto', 'Desça e alterne o lado'], { t: { handF: [xb, yb] } });
    pull('x2d-barra-pegada-aberta', [IN + ': pegada mais larga que os ombros', 'Puxe o peito em direção à barra', 'Queixo acima da barra', 'Desça com controle']);
    pull('x2d-chin-up', [IN + ': palmas voltadas para você', 'Puxe até o queixo passar da barra', 'Segure um instante', 'Desça com controle']);
    var xr = 1.25, yr = 1.0;
    function row(th, bench) { var ay = 0.45 + 0.12, rad = th * R2D, c = Math.cos(rad), s = Math.sin(rad), hip = [(TH + SH) * c, ay + (TH + SH) * s], sh = [hip[0] + T * c, hip[1] + T * s];
      return P({ hip: hip, tor: 90 - th, hd: 8, handN: [xr, yr], handF: [xr, yr], footN: [0, ay], footF: [0.03, ay], fa: -75 }); }
    var rowTop = (function () { var ay = 0.57, th = 22, rad = th * R2D, c = Math.cos(rad), s = Math.sin(rad), hip = [0.86 * c, ay + 0.86 * s]; return P({ hip: hip, tor: 90 - th, hd: 8, handN: [xr, yr], handF: [xr, yr], footN: [0, ay], footF: [0.03, ay], fa: -75 }); })();
    var rowBot = (function () { var ay = 0.57, th = -2, rad = th * R2D, c = Math.cos(rad), s = Math.sin(rad), hip = [0.86 * c, ay + 0.86 * s]; return P({ hip: hip, tor: 90 - th, hd: 8, handN: [xr, yr], handF: [xr, yr], footN: [0, ay], footF: [0.03, ay], fa: -75 }); })();
    scene('x2d-barra-australiana', { x0: -0.6, x1: 2.0, y1: 1.5 }, { bar: { x: xr, y: yr }, bench: { x0: -0.2, x1: 0.2, y: 0.45 } }, [[0.9, rowBot, IN + ': pés elevados, braços estendidos'], [1.6, rowTop, 'Puxe o peito até a barra'], [0.6, rowTop, 'Junte as escápulas'], [1.6, rowBot, 'Desça com controle']]);
  })();

  /* CARDIO E FOOTWORK (burpee com deslocamento lateral) */
  (function () {
    var st = stand(0.9, 2, { hx: 0.05, handN: [0.2, 0.9], handF: [0.15, 0.9], footN: [0.05, 0.07], footF: [-0.03, 0.07] });
    var sq = stand(0.42, 42, { hx: -0.05, handN: [0.45, 0.0], handF: [0.4, 0.0], footN: [0.05, 0.07], footF: [-0.03, 0.07] });
    var pk = plank(20, { hx: 0.0 }); pk = P(Object.assign({}, pk, { hip: [pk.hip[0] + 0.45, pk.hip[1]], handN: [0.45 + 0.0, 0], handF: [0.4, 0] }));
    var pl = plank(22, { hx: 1.28 }); pl.handN = [1.28, 0]; pl.handF = [1.23, 0];
    var jp = stand(1.25, 0, { hx: 0.45, handN: [0.5, 1.8], handF: [0.45, 1.8], footN: [0.45, 0.35], footF: [0.4, 0.3] });
    scene('x2d-burpee-lateral', { x0: -0.7, x1: 2.6, y1: 2.0 }, {}, [[0.8, Object.assign({}, st, { hip: [0.2, 0.9], footN: [0.2, 0.07], footF: [0.14, 0.07], handN: [0.35, 0.9], handF: [0.3, 0.9] }), IN + ': em pé'], [0.7, Object.assign({}, sq, { hip: [0.75, 0.42], handN: [1.15, 0.0], handF: [1.1, 0.0], footN: [0.75, 0.07], footF: [0.7, 0.07] }), 'Agache e apoie as mãos'], [0.6, pl, 'Salte os pés para trás: prancha'], [0.6, Object.assign({}, sq, { hip: [0.75, 0.42], handN: [1.15, 0.0], handF: [1.1, 0.0], footN: [0.75, 0.07], footF: [0.7, 0.07] }), 'Traga os pés para perto das mãos'], [0.7, Object.assign({}, jp, { hip: [0.95, 1.25], handN: [1.0, 1.8], handF: [0.95, 1.8], footN: [0.95, 0.35], footF: [0.9, 0.3] }), 'Salte para cima, deslocando-se para o lado'], [0.7, Object.assign({}, st, { hip: [1.15, 0.9], footN: [1.15, 0.07], footF: [1.09, 0.07], handN: [1.3, 0.9], handF: [1.25, 0.9] }), 'Aterrisse; repita para o outro lado']]);
  })();

  /* ---- motor ---- */
  function slugs() { return Object.keys(S); }
  function total(slug) { return S[slug].kfs.reduce(function (t, k) { return t + k[0]; }, 0); }
  function poseAt(slug, t) {
    var sc = S[slug], tt = t % total(slug), acc = 0, i;
    for (i = 0; i < sc.kfs.length; i++) { if (tt < acc + sc.kfs[i][0]) break; acc += sc.kfs[i][0]; }
    if (i >= sc.kfs.length) i = sc.kfs.length - 1;
    var cur = sc.kfs[i], nxt = sc.kfs[(i + 1) % sc.kfs.length], u = Math.max(0, Math.min(1, (tt - acc) / cur[0]));
    var a = cur[1], b = nxt[1];
    // mantém a pose durante o primeiro 55% do trecho e só então interpola até a próxima (evita "deslizar" o tempo todo)
    var uu = ease(Math.max(0, (u - 0.25) / 0.75));
    var pose = (cur[1] === nxt[1]) ? a : mixp(a, b, uu);
    return { pose: pose, cap: u < 0.999 && uu < 0.5 ? cur[2] : nxt[2], scene: sc };
  }
  function skeleton(p) {
    var sh = [p.hip[0] + T * Math.sin(p.tor * R2D), p.hip[1] + T * Math.cos(p.tor * R2D)];
    var nd = (p.tor + p.hd) * R2D, head = [sh[0] + (NECK + HR) * Math.sin(nd), sh[1] + (NECK + HR) * Math.cos(nd)];
    var aN = ik(sh, p.handN, UA, FA, p.eb), aF = ik(sh, p.handF, UA, FA, p.eb), lN = ik(p.hip, p.footN, TH, SH, p.kb), lF = ik(p.hip, p.footF, TH, SH, p.kb);
    var toe = function (a) { var r = p.fa * R2D; return [a[0] + 0.13 * Math.cos(r), a[1] + 0.13 * Math.sin(r)]; };
    return { hip: p.hip, sh: sh, head: head, armN: aN, armF: aF, legN: lN, legF: lF, toeN: toe(lN.end), toeF: toe(lF.end) };
  }
  var api = { poseAt: poseAt, skeleton: skeleton, slugs: slugs, total: total, scenes: S, PAL: PAL };
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof document === 'undefined') return;

  /* ---- desenho no navegador ---- */
  function draw(cv, slug, t) {
    var ctx = cv.getContext('2d'), w = cv.width, h = cv.height, r = poseAt(slug, t), sc = r.scene, sk = skeleton(r.pose), v = sc.view;
    var spanX = v.x1 - v.x0, spanY = spanX * h / w, s = w / spanX, fy = h - 0.14 * s;       // chão a 14% da base
    var X = function (x) { return (x - v.x0) * s; }, Y = function (y) { return fy - y * s; };
    ctx.fillStyle = PAL.bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = PAL.floor; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(w, Y(0)); ctx.stroke();
    if (sc.props.bench) { var b = sc.props.bench; ctx.fillStyle = '#1b2740'; ctx.fillRect(X(b.x0), Y(b.y), (b.x1 - b.x0) * s, b.y * s); }
    if (sc.props.bar) { var br = sc.props.bar; ctx.strokeStyle = PAL.prop; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(X(br.x), Y(br.y), 0.03 * s, 0, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(br.x), Y(br.y) - 0.03 * s); ctx.lineTo(X(br.x), 0); ctx.strokeStyle = '#1b2740'; ctx.stroke(); }
    function seg(pts, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(function (q, i) { i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1])); }); ctx.stroke(); }
    var lw = Math.max(4, 0.045 * s);
    seg([sk.hip, sk.legF.mid, sk.legF.end, sk.toeF], PAL.far, lw); seg([sk.sh, sk.armF.mid, sk.armF.end], PAL.far, lw);
    seg([sk.hip, sk.sh], PAL.body, lw * 1.5);
    seg([sk.hip, sk.legN.mid, sk.legN.end, sk.toeN], PAL.near, lw); seg([sk.sh, sk.armN.mid, sk.armN.end], PAL.near, lw);
    ctx.fillStyle = PAL.body; ctx.beginPath(); ctx.arc(X(sk.head[0]), Y(sk.head[1]), HR * s, 0, 7); ctx.fill();
    ctx.fillStyle = PAL.accent; ctx.font = '600 ' + Math.round(0.07 * s) + 'px "DM Sans",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(r.cap, w / 2, h - 0.04 * s);
  }
  function mount(el, slug) {
    if (!S[slug]) return null;
    var cv = document.createElement('canvas'); cv.width = 640; cv.height = 400; cv.style.cssText = 'width:100%;height:auto;border-radius:12px;display:block;background:' + PAL.bg;
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Animação da execução do exercício'); el.appendChild(cv);
    var t0 = Date.now(), run = true;
    (function loop() { if (!run || !cv.isConnected) return; draw(cv, slug, (Date.now() - t0) / 1000); (window.requestAnimationFrame || setTimeout)(loop, 16); })();
    return function () { run = false; };
  }
  root.BHAnim = { mount: mount, slugs: slugs, poseAt: poseAt, skeleton: skeleton };
})(typeof window !== 'undefined' ? window : this);
