(function () {
  'use strict';

  const SHAPES = [
    { id: 'tri', name: '三角柱' },
    { id: 'sq', name: '四角柱' },
    { id: 'cyl', name: '円柱' },
    { id: 'pyr', name: '正四角錐' },
    { id: 'cone', name: '円錐' },
    { id: 'sph', name: '球' }
  ];

  // 直角三角形になる整数の3辺（直角をはさむ2辺と斜辺）
  const TRIPLES = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [7, 24, 25], [9, 12, 15]];

  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // ---------- 展開図（おおよその形）----------
  const T = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" class="lbl">${s}</text>`;
  const R = (x, y, w, h, label) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="face"/>` + (label ? T(x + w / 2, y + h / 2, label) : '');
  const P = (pts) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" class="face"/>`;
  const wrap = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" class="net-svg" role="img">${inner}</svg>`;

  // ---------- 三角柱：立体 ⇄ 展開図（なめらかな移動）----------
  let morphAnim = null;

  // 面ごとに、立体の頂点と展開図の頂点を同じ順番で対応づける
  function triMorph(a, b, c, h) {
    const pad = 20;
    // 立体（斜めから見た図）：直角の頂点を O、他を A・B、底面は z=0、上面は z=h
    const k = Math.min(220 / (0.866 * (a + b)), 220 / (0.5 * (a + b) + h));
    const ox = pad + b * 0.866 * k, oy = pad + h * k;
    const P3 = (x, y, z) => [ox + (x - y) * 0.866 * k, oy + (x + y) * 0.5 * k - z * k];
    const O0 = P3(0, 0, 0), A0 = P3(a, 0, 0), B0 = P3(0, b, 0);
    const O1 = P3(0, 0, h), A1 = P3(a, 0, h), B1 = P3(0, b, h);

    // 展開図：側面は『面OA → 面AB → 面OB』の順に並べ、底面の三角形を面OAの上下に付ける
    const s = Math.min(200 / (a + b + c), 200 / (h + 2 * b));
    const x0 = 50, y0 = pad + b * s;
    const as = a * s, bs = b * s, cs = c * s, hs = h * s;
    const xAB = x0 + as, xB = x0 + (a + c) * s, xO = x0 + (a + b + c) * s;
    const faces = [
      { kind: 'base', right: [0], solid: [O0, A0, B0], net: [[x0, y0 + hs], [x0 + as, y0 + hs], [x0, y0 + hs + bs]] },
      { kind: 'base', right: [0], solid: [O1, A1, B1], net: [[x0, y0], [x0 + as, y0], [x0, y0 - bs]] },
      { kind: 'side', right: [0, 1, 2, 3], solid: [O0, A0, A1, O1], net: [[x0, y0 + hs], [xAB, y0 + hs], [xAB, y0], [x0, y0]] },
      { kind: 'side', right: [0, 1, 2, 3], solid: [A0, B0, B1, A1], net: [[xAB, y0 + hs], [xB, y0 + hs], [xB, y0], [xAB, y0]] },
      { kind: 'side', right: [0, 1, 2, 3], solid: [O0, B0, B1, O1], net: [[xO, y0 + hs], [xB, y0 + hs], [xB, y0], [xO, y0]] }
    ];
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const labels = [
      { text: `${a}cm`, solid: mid(O0, A0), net: [x0 + as / 2, y0 + hs + 14], anchor: 'middle' },
      { text: `${b}cm`, solid: mid(O0, B0), net: [x0 - 6, y0 + hs + bs / 2], anchor: 'end' },
      { text: `${c}cm`, solid: mid(A0, B0), net: [xAB + cs / 2, y0 + hs + 14], anchor: 'middle' },
      { text: `${h}cm`, solid: mid(O0, O1), net: [x0 - 6, y0 + hs / 2], anchor: 'end' }
    ];
    return { faces, labels };
  }

  // 直角の頂点に、小さな四角形の直角マークを付ける（隣の頂点への向きから描く）
  function rightMarks(pts, idxs) {
    if (!idxs) return '';
    const n = pts.length, z = 7;
    return idxs
      .map((i) => {
        const V = pts[i], P = pts[(i - 1 + n) % n], N = pts[(i + 1) % n];
        const unit = (q) => {
          const dx = q[0] - V[0], dy = q[1] - V[1], d = Math.hypot(dx, dy) || 1;
          return [dx / d, dy / d];
        };
        const u = unit(P), w = unit(N);
        const a = [V[0] + u[0] * z, V[1] + u[1] * z];
        const b = [a[0] + w[0] * z, a[1] + w[1] * z];
        const c = [V[0] + w[0] * z, V[1] + w[1] * z];
        return `<polyline points="${[a, b, c].map((q) => q.map((x) => x.toFixed(1)).join(',')).join(' ')}" class="rt"/>`;
      })
      .join('');
  }

  // t: 0＝立体、1＝展開図。頂点を直線的に補間して描く
  function morphSvg(m, t, hl) {
    const L = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const polys = m.faces
      .map((f) => {
        const arr = f.solid.map((p, i) => L(p, f.net[i]));
        const pts = arr.map((v) => v.map((x) => x.toFixed(1)).join(',')).join(' ');
        return `<polygon class="face ${hl.includes(f.kind) ? 'hl' : ''}" points="${pts}"/>` + rightMarks(arr, f.right);
      })
      .join('');
    const texts = m.labels
      .map((l) => {
        const [x, y] = L(l.solid, l.net);
        const anchor = t < 0.5 ? 'middle' : l.anchor;
        return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle" class="lbl">${l.text}</text>`;
      })
      .join('');
    return `<svg viewBox="0 0 300 260" class="net-svg" role="img">${polys}${texts}</svg>`;
  }

  function drawMorph() {
    const el = document.getElementById('morph');
    const p = state.p;
    if (!el || !p || !p.morph) return;
    const hl =
      state.idx >= p.steps.length ? ['base', 'side'] : state.idx === 0 ? ['base'] : state.idx === 1 ? ['side'] : ['base', 'side'];
    el.innerHTML = morphSvg(p.morph, state.t, hl);
  }

  function figureHtml(p) {
    if (!p.morph) return `<div class="net">${p.net}</div>`;
    requestAnimationFrame(drawMorph);
    const label = state.t >= 0.5 ? '立体にもどす' : '展開する';
    return `<div id="morph" class="net"></div><div class="btns"><button class="btn" data-act="unfold">${label}</button></div>`;
  }

  function animateTo(target) {
    cancelAnimationFrame(morphAnim);
    const from = state.t, dur = 900;
    let start = null;
    state.animating = true;
    const frame = (now) => {
      if (start === null) start = now;
      const u = Math.max(0, Math.min(1, (now - start) / dur));
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      state.t = from + (target - from) * e;
      drawMorph();
      if (u < 1) {
        morphAnim = requestAnimationFrame(frame);
      } else {
        state.t = target;
        state.animating = false;
        render();
      }
    };
    morphAnim = requestAnimationFrame(frame);
  }

  function toggleMorph() {
    if (state.animating || !state.p || !state.p.morph) return;
    animateTo(state.t >= 0.5 ? 0 : 1);
  }

  function netSq(a, h) {
    const pad = 20;
    const s = Math.min(220 / (4 * a), 170 / (2 * a + h));
    const x0 = pad, y1 = pad + a * s;
    let inner = '';
    for (let i = 0; i < 4; i++) inner += R(x0 + i * a * s, y1, a * s, h * s, `${a}`);
    inner += R(x0 + a * s, pad, a * s, a * s, `${a}`);
    inner += R(x0 + a * s, y1 + h * s, a * s, a * s, `${a}`);
    return wrap(4 * a * s + 2 * pad, (2 * a + h) * s + 2 * pad, inner);
  }

  function netCyl(r, h) {
    const pad = 20;
    const s = Math.min(220 / (2 * Math.PI * r), 170 / (h + 4 * r));
    const W = 2 * Math.PI * r * s + 2 * pad;
    const cx = W / 2;
    const rectTop = pad + 2 * r * s;
    const inner =
      `<circle cx="${cx}" cy="${pad + r * s}" r="${r * s}" class="face"/>` +
      R(pad, rectTop, 2 * Math.PI * r * s, h * s, `円周 2π×${r}`) +
      `<circle cx="${cx}" cy="${rectTop + h * s + r * s}" r="${r * s}" class="face"/>`;
    return wrap(W, rectTop + h * s + 2 * r * s + pad, inner);
  }

  function netPyr(a, l) {
    const pad = 20;
    const s = 200 / (a + 2 * l);
    const x0 = pad + l * s, y0 = pad + l * s, as = a * s, ls = l * s;
    const inner =
      R(x0, y0, as, as, `${a}`) +
      P([[x0, y0], [x0 + as, y0], [x0 + as / 2, y0 - ls]]) +
      P([[x0, y0 + as], [x0 + as, y0 + as], [x0 + as / 2, y0 + as + ls]]) +
      P([[x0, y0], [x0, y0 + as], [x0 - ls, y0 + as / 2]]) +
      P([[x0 + as, y0], [x0 + as, y0 + as], [x0 + as + ls, y0 + as / 2]]);
    const W = (a + 2 * l) * s + 2 * pad;
    return wrap(W, W, inner);
  }

  function netCone(r, l) {
    const pad = 20;
    const s = 110 / l;
    const Rr = l * s;
    const cx = Rr + pad, cy = Rr + pad;
    const theta = (360 * r) / l;
    const rad = (theta * Math.PI) / 180;
    const p1 = [cx, cy - Rr];
    const p2 = [cx + Rr * Math.sin(rad), cy - Rr * Math.cos(rad)];
    const large = theta > 180 ? 1 : 0;
    const inner =
      `<path d="M ${cx} ${cy} L ${p1[0]} ${p1[1]} A ${Rr} ${Rr} 0 ${large} 1 ${p2[0]} ${p2[1]} Z" class="face"/>` +
      T(cx, cy - Rr / 2, `母線 ${l}`);
    return wrap(2 * Rr + 2 * pad, 2 * Rr + 2 * pad, inner);
  }

  // ---------- 3択の作成 ----------
  // correct: { text, value, explain }
  // cands:   [{ text, value, msg }] 間違いの候補（msg は、その間違いの指摘）
  // 正解と同じ値になる候補は除外し、残りから2つを選ぶ
  function makeStep(q, correct, cands) {
    const seen = new Set([correct.value]);
    const pool = shuffle(cands.slice()).filter((c) => {
      if (seen.has(c.value)) return false;
      seen.add(c.value);
      return true;
    });
    if (pool.length < 2) throw new Error('間違いの候補が足りません');
    const opts = shuffle([
      { text: correct.text, ok: true, msg: correct.explain },
      { text: pool[0].text, ok: false, msg: pool[0].msg },
      { text: pool[1].text, ok: false, msg: pool[1].msg }
    ]);
    return { q, opts };
  }

  // ---------- 問題の生成 ----------
  const gens = {
    tri() {
      const [a, b, c] = pick(TRIPLES);
      const h = rnd(3, 12);
      const base = (a * b) / 2;
      const lat = h * (a + b + c);
      const total = base * 2 + lat;
      return {
        dims: [`底面は直角三角形（直角をはさむ辺 ${a}cm と ${b}cm、斜辺 ${c}cm）`, `高さ ${h}cm`],
        morph: triMorph(a, b, c, h),
        final: `${total} cm²`,
        steps: [
          makeStep('底面積はいくつですか？',
            { text: `½ × ${a} × ${b} = ${base}`, value: base, explain: '底面は直角三角形です。『底辺 × 高さ ÷ 2』で求めます。直角をはさむ2辺がそれぞれ底辺と高さになります。' },
            [
              { text: `${a} × ${b} = ${a * b}`, value: a * b, msg: '三角形の面積は、長方形の半分です。『½』を忘れています。' },
              { text: `½ × ${a} × ${c} = ${(a * c) / 2}`, value: (a * c) / 2, msg: `斜辺（${c}cm）は、直角をはさむ辺ではありません。直角をはさむ ${a}cm と ${b}cm を使います。` },
              { text: `${a} + ${b} = ${a + b}`, value: a + b, msg: '面積は足し算ではなく、掛け算で求めます。' }
            ]),
          makeStep('側面積はいくつですか？',
            { text: `${h} × (${a} + ${b} + ${c}) = ${lat}`, value: lat, explain: '側面を切り開くと、横が『底面の周の長さ』、縦が『高さ』の長方形になります。側面は3つあるので、3辺すべてを足します。' },
            [
              { text: `${h} × (${a} + ${b}) = ${h * (a + b)}`, value: h * (a + b), msg: `斜辺（${c}cm）の側面を忘れています。側面は3つあります。` },
              { text: `${a} × ${b} × ${h} = ${a * b * h}`, value: a * b * h, msg: 'それは立体の体積の式です。側面積は、側面の面積をすべて足して求めます。' },
              { text: `${h} × ${c} = ${h * c}`, value: h * c, msg: '辺が1つだけでは、側面全体になりません。底面の周の長さは3辺の合計です。' }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base} × 2 + ${lat} = ${total}`, value: total, explain: '底面は上と下の2つあるので、2倍して側面積と足します。' },
            [
              { text: `${base} + ${lat} = ${base + lat}`, value: base + lat, msg: '底面は上と下の2つあります。1つ分だけ足りません。' },
              { text: `${base} × 3 + ${lat} = ${base * 3 + lat}`, value: base * 3 + lat, msg: '底面は2つです。3つではありません。' },
              { text: `${base} × 2 + ${h} × ${c} = ${base * 2 + h * c}`, value: base * 2 + h * c, msg: '側面積は3つの面の合計です。一部の面だけを使っています。' }
            ])
        ]
      };
    },
    sq() {
      const a = rnd(2, 10), h = rnd(2, 12);
      const base = a * a;
      const lat = 4 * a * h;
      const total = base * 2 + lat;
      return {
        dims: [`底面は一辺 ${a}cm の正方形`, `高さ ${h}cm`],
        net: netSq(a, h),
        final: `${total} cm²`,
        steps: [
          makeStep('底面積はいくつですか？',
            { text: `${a} × ${a} = ${base}`, value: base, explain: '正方形の面積は『一辺 × 一辺』です。' },
            [
              { text: `${a} × 4 = ${4 * a}`, value: 4 * a, msg: '一辺の4つ分は、底面の周の長さです。面積ではありません。' },
              { text: `${a} × ${a} × 2 = ${2 * base}`, value: 2 * base, msg: '底面は1つ分の面積です。2倍するのは表面積を求めるときです。' },
              { text: `${a} + ${a} = ${2 * a}`, value: 2 * a, msg: '面積は足し算ではなく、掛け算で求めます。' }
            ]),
          makeStep('側面積はいくつですか？',
            { text: `(${a} × 4) × ${h} = ${lat}`, value: lat, explain: '側面の横の長さは、底面の周の長さ（一辺の4つ分）です。縦は高さです。' },
            [
              { text: `${a} × ${a} × ${h} = ${a * a * h}`, value: a * a * h, msg: 'それは立体の体積の式です。側面積は、側面の面積を足して求めます。' },
              { text: `${a} × 4 + ${h} = ${4 * a + h}`, value: 4 * a + h, msg: '周と高さを足しています。側面は、周と高さを掛けた長方形です。' },
              { text: `${a} × ${h} = ${a * h}`, value: a * h, msg: '側面は4つあります。1つ分だけでは足りません。' }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base} × 2 + ${lat} = ${total}`, value: total, explain: '底面は上と下の2つあるので、2倍して側面積と足します。' },
            [
              { text: `${base} + ${lat} = ${base + lat}`, value: base + lat, msg: '底面は上と下の2つあります。' },
              { text: `${base} × 4 + ${lat} = ${base * 4 + lat}`, value: base * 4 + lat, msg: '底面は2つです。4つではありません。' },
              { text: `${base} × 2 + ${h} × ${a} = ${base * 2 + h * a}`, value: base * 2 + h * a, msg: '側面は4つあります。1つ分だけでは足りません。' }
            ])
        ]
      };
    },
    cyl() {
      const r = rnd(1, 8), h = rnd(1, 12);
      const base = r * r;
      const lat = 2 * r * h;
      const total = base * 2 + lat;
      return {
        dims: [`底面の半径 ${r}cm`, `高さ ${h}cm`],
        net: netCyl(r, h),
        final: `${total}π cm²（π ≒ 3.14 として約 ${(total * 3.14).toFixed(1)} cm²）`,
        steps: [
          makeStep('底面積はいくつですか？（πは付けたままで答えます）',
            { text: `π × ${r}² = ${base}π`, value: base, explain: '円の面積は『π × 半径 × 半径』です。' },
            [
              { text: `2π × ${r} = ${2 * r}π`, value: 2 * r, msg: 'それは円周の長さです。面積は『π × 半径 × 半径』です。' },
              { text: `2π × ${r}² = ${2 * base}π`, value: 2 * base, msg: '円の面積は1つ分です。2倍は表面積を求めるときに行います。' },
              { text: `π × ${r} = ${r}π`, value: r, msg: '半径は2回かけます。1回だけでは面積になりません。' }
            ]),
          makeStep('側面積はいくつですか？',
            { text: `2π × ${r} × ${h} = ${lat}π`, value: lat, explain: '側面を切り開くと、横が底面の円周（2π × 半径）、縦が高さの長方形になります。' },
            [
              { text: `π × ${r}² × ${h} = ${base * h}π`, value: base * h, msg: 'それは立体の体積の式です。側面積は長方形の面積です。' },
              { text: `π × ${r} × ${h} = ${r * h}π`, value: r * h, msg: '円周は『2π × 半径』です。2π の『2』を忘れています。' },
              { text: `2π × ${r} × ${h} × 2 = ${4 * r * h}π`, value: 4 * r * h, msg: '側面は長方形が1つだけです。2倍しすぎています。' }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base}π × 2 + ${lat}π = ${total}π`, value: total, explain: '底面は上と下の2つあるので、2倍して側面積と足します。' },
            [
              { text: `${base}π + ${lat}π = ${base + lat}π`, value: base + lat, msg: '底面は上と下の2つあります。1つ分だけ足りません。' },
              { text: `${base}π × 2 + ${r * h}π = ${base * 2 + r * h}π`, value: base * 2 + r * h, msg: '側面積の計算で、円周の『2』を忘れています。' },
              { text: `${base}π × 3 + ${lat}π = ${base * 3 + lat}π`, value: base * 3 + lat, msg: '底面は2つです。3つではありません。' }
            ])
        ]
      };
    },
    pyr() {
      const a = rnd(2, 10);
      const l = rnd(Math.ceil(a / 2) + 1, 15);
      const base = a * a;
      const lat = 2 * a * l;
      const total = base + lat;
      return {
        dims: [`底面は一辺 ${a}cm の正方形`, `斜高（側面の三角形の高さ）${l}cm`],
        net: netPyr(a, l),
        final: `${total} cm²`,
        steps: [
          makeStep('底面積はいくつですか？',
            { text: `${a} × ${a} = ${base}`, value: base, explain: '正方形の面積は『一辺 × 一辺』です。' },
            [
              { text: `${a} × 4 = ${4 * a}`, value: 4 * a, msg: '一辺の4つ分は周の長さです。面積ではありません。' },
              { text: `${a} × ${a} × 2 = ${2 * base}`, value: 2 * base, msg: '角錐の底面は1つだけです。2倍はしません。' },
              { text: `${a} + ${a} = ${2 * a}`, value: 2 * a, msg: '面積は足し算ではなく、掛け算で求めます。' }
            ]),
          makeStep('側面積はいくつですか？',
            { text: `4 × (½ × ${a} × ${l}) = ${lat}`, value: lat, explain: `側面は合同な二等辺三角形4つです。三角形の高さは斜高（${l}cm）を使います。立体の高さではありません。` },
            [
              { text: `4 × ${a} × ${l} = ${4 * a * l}`, value: 4 * a * l, msg: '三角形の面積には『½』が必要です。' },
              { text: `4 × (½ × ${l} × ${l}) = ${2 * l * l}`, value: 2 * l * l, msg: `三角形の底辺は、正方形の一辺（${a}cm）です。斜高は高さに使います。` },
              { text: `${a} × ${l} = ${a * l}`, value: a * l, msg: '側面は三角形4つ分です。1つ分だけでは足りません。' }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base} + ${lat} = ${total}`, value: total, explain: '角錐の底面は1つだけなので、足すだけです。' },
            [
              { text: `${base} × 2 + ${lat} = ${base * 2 + lat}`, value: base * 2 + lat, msg: '角錐の底面は1つだけです。2倍はしません。' },
              { text: `${base} + ${a} × ${l} = ${base + a * l}`, value: base + a * l, msg: '側面積は三角形4つ分です。三角形1つ分の計算が不足しています。' },
              { text: `${base} + ${4 * lat} = ${base + 4 * lat}`, value: base + 4 * lat, msg: '側面積は、すでに4つ分を計算した値です。もう一度4倍してはいけません。' }
            ])
        ]
      };
    },
    cone() {
      const r = rnd(2, 6);
      const k = pick([2, 3, 4]);
      const l = r * k;
      const base = r * r;
      const lat = r * l;
      const total = base + lat;
      return {
        dims: [`底面の半径 ${r}cm`, `母線 ${l}cm`],
        net: netCone(r, l),
        final: `${total}π cm²（π ≒ 3.14 として約 ${(total * 3.14).toFixed(1)} cm²）`,
        steps: [
          makeStep('底面積はいくつですか？（πは付けたままで答えます）',
            { text: `π × ${r}² = ${base}π`, value: base, explain: '底面は円なので、『π × 半径 × 半径』です。' },
            [
              { text: `2π × ${r} = ${2 * r}π`, value: 2 * r, msg: 'それは円周の長さです。面積は『π × 半径 × 半径』です。' },
              { text: `2π × ${r}² = ${2 * base}π`, value: 2 * base, msg: '円の面積は1つ分です。2倍はしません。' },
              { text: `π × ${r} = ${r}π`, value: r, msg: '半径は2回かけます。1回だけでは面積になりません。' }
            ]),
          makeStep('側面積はいくつですか？',
            { text: `π × ${r} × ${l} = ${lat}π`, value: lat, explain: `側面の展開図は扇形です。扇形の弧の長さは底面の円周（2π × ${r}）で、半径は母線（${l}cm）です。扇形の面積は『½ × 弧 × 半径』なので、πrl になります。` },
            [
              { text: `2π × ${r} × ${l} = ${2 * lat}π`, value: 2 * lat, msg: '扇形の面積は『½ × 弧 × 半径』です。2倍しすぎています。' },
              { text: `π × ${r}² × ${l} = ${base * l}π`, value: base * l, msg: 'それは立体の体積の式です。側面積は扇形の面積です。' },
              { text: `π × ${l}² = ${l * l}π`, value: l * l, msg: `半径は底面の半径（${r}cm）です。母線（${l}cm）ではありません。` }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base}π + ${lat}π = ${total}π`, value: total, explain: '底面は1つ、側面は扇形1つ分です。足すだけで求められます。' },
            [
              { text: `${base}π × 2 + ${lat}π = ${base * 2 + lat}π`, value: base * 2 + lat, msg: '円錐の底面は1つだけです。2倍はしません。' },
              { text: `${base}π + ${lat}π × 2 = ${base + lat * 2}π`, value: base + lat * 2, msg: '側面は扇形1つ分です。2倍はしません。' },
              { text: `${base}π + ${r}π = ${base + r}π`, value: base + r, msg: `側面積は母線（${l}cm）を使います。底面の半径だけでは足りません。` }
            ])
        ]
      };
    },
    sph() {
      const r = rnd(1, 10);
      const total = 4 * r * r;
      return {
        dims: [`半径 ${r}cm`],
        net: '<p class="nonet">球は展開図にできないため、図の代わりに公式で考えます。</p>',
        final: `${total}π cm²（π ≒ 3.14 として約 ${(total * 3.14).toFixed(1)} cm²）`,
        steps: [
          makeStep('球の表面積はいくつですか？（πは付けたままで答えます）',
            { text: `4 × π × ${r}² = ${total}π`, value: total, explain: '球の表面積は、同じ半径の円の面積（πr²）の4つ分です。' },
            [
              { text: `4π × ${r} = ${4 * r}π`, value: 4 * r, msg: '半径は2乗します。1回だけかけるのは間違いです。' },
              { text: `2 × π × ${r}² = ${2 * r * r}π`, value: 2 * r * r, msg: '半球の表面積と混同しています。球は円の4つ分です。' },
              { text: `π × ${r}² = ${r * r}π`, value: r * r, msg: 'それは円の面積です。球は、その4つ分です。' }
            ])
        ]
      };
    }
  };

  // ---------- 画面 ----------
  const state = { shape: 'tri', p: null, idx: 0, bad: [], ok: false, msg: '', t: 0, animating: false };

  const shapeName = (id) => SHAPES.find((s) => s.id === id).name;

  function renderNav() {
    document.getElementById('shape-nav').innerHTML = SHAPES.map(
      (s) => `<button class="pill ${s.id === state.shape ? 'on' : ''}" data-shape="${s.id}">${s.name}</button>`
    ).join('');
  }

  function render() {
    renderNav();
    const p = state.p;
    const box = document.getElementById('problem');
    const dims = `<ul class="dims">${p.dims.map((d) => `<li>${d}</li>`).join('')}</ul>${figureHtml(p)}`;

    if (state.idx >= p.steps.length) {
      box.innerHTML = `
        <h2 class="q">${shapeName(state.shape)}の表面積</h2>
        ${dims}
        <p class="final">答え：${p.final}</p>
        <div class="btns"><button class="btn main" data-act="new">次の問題</button></div>`;
      return;
    }

    const st = p.steps[state.idx];
    const choices = st.opts
      .map((o, i) => {
        const cls = ['choice', state.bad.includes(i) ? 'bad' : '', state.ok && o.ok ? 'good' : ''].join(' ');
        const dis = state.ok || state.bad.includes(i) ? 'disabled' : '';
        return `<button class="${cls}" data-opt="${i}" ${dis}>${String.fromCharCode(65 + i)}．${o.text}</button>`;
      })
      .join('');

    box.innerHTML = `
      <h2 class="q">${shapeName(state.shape)}の表面積　ステップ ${state.idx + 1} / ${p.steps.length}</h2>
      ${dims}
      <p class="qtext">${st.q}</p>
      <div class="choices">${choices}</div>
      <p class="msg">${state.msg}</p>
      <div class="btns">
        ${state.ok ? '<button class="btn main" data-act="next">次へ</button>' : ''}
        <button class="btn" data-act="new">新しい問題</button>
      </div>`;
  }

  // 数値の組み合わせによっては間違いの候補が足りない場合があるため、作り直す
  function build(id) {
    for (let i = 0; i < 100; i++) {
      try {
        return gens[id]();
      } catch (e) {
        // 次の数値で作り直す
      }
    }
    throw new Error('問題を作れませんでした');
  }

  function newProblem() {
    state.p = build(state.shape);
    state.idx = 0;
    cancelAnimationFrame(morphAnim);
    state.t = 0;
    state.animating = false;
    state.bad = [];
    state.ok = false;
    state.msg = '';
    render();
  }

  function choose(i) {
    const o = state.p.steps[state.idx].opts[i];
    if (o.ok) {
      state.ok = true;
      state.msg = `✅ 正解です。${o.msg}`;
    } else {
      state.bad.push(i);
      state.msg = `❌ ${o.msg}（ほかの選択肢をもう一度選べます）`;
    }
    render();
  }

  document.addEventListener('click', (e) => {
    const shapeBtn = e.target.closest('[data-shape]');
    if (shapeBtn) {
      state.shape = shapeBtn.dataset.shape;
      newProblem();
      return;
    }
    const optBtn = e.target.closest('[data-opt]');
    if (optBtn && state.p && !optBtn.disabled) {
      choose(Number(optBtn.dataset.opt));
      return;
    }
    const actBtn = e.target.closest('[data-act]');
    if (!actBtn || !state.p) return;
    const act = actBtn.dataset.act;
    if (act === 'unfold') toggleMorph();
    if (act === 'new') newProblem();
    if (act === 'next') {
      state.idx += 1;
      state.bad = [];
      state.ok = false;
      state.msg = '';
      render();
    }
  });

  newProblem();
})();
