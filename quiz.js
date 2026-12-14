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
  const NC = 24; // 円を近似する頂点数

  // 各ステップの公式（ヒント用）
  const FORMULA = {
    tri: ['底面積 ＝ ½ × 底辺 × 高さ（直角をはさむ2辺）', '側面積 ＝ 底面の周の長さ × 立体の高さ', '表面積 ＝ 底面積 × 2 ＋ 側面積', '容積（体積）＝ 底面積 × 高さ（底面を高さ分積み上げる）'],
    sq: ['底面積 ＝ 縦 × 横', '側面積 ＝ (縦 ＋ 横) × 2 × 高さ', '表面積 ＝ 底面積 × 2 ＋ 側面積', '容積（体積）＝ 底面積 × 高さ（底面を高さ分積み上げる）'],
    cyl: ['底面積 ＝ π × 半径 × 半径', '側面積 ＝ 2π × 半径 × 高さ（円周 × 高さ）', '表面積 ＝ 底面積 × 2 ＋ 側面積', '容積（体積）＝ 底面積 × 高さ（底面を高さ分積み上げる）'],
    pyr: ['底面積 ＝ 一辺 × 一辺', '側面積 ＝ (½ × 一辺 × 斜高) × 4', '表面積 ＝ 底面積 ＋ 側面積（底面は1つ）', '容積（体積）＝ 底面積 × 高さ ÷ 3（錐は柱の3分の1）'],
    cone: ['底面積 ＝ π × 半径 × 半径', '側面積 ＝ π × 半径 × 母線（扇形の面積）', '表面積 ＝ 底面積 ＋ 側面積（底面は1つ）', '容積（体積）＝ 底面積 × 高さ ÷ 3（錐は柱の3分の1）'],
    sph: ['表面積 ＝ 4 × π × 半径 × 半径（円の4つ分）', '容積（体積）＝ 4/3 × π × 半径³（身の上に心配ある）']
  };

  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  const round1 = (v) => Math.round(v * 10) / 10;
  const fmt = (v) => Number.isInteger(v) ? `${v}` : Number.isInteger(v * 3) ? `${v * 3}/3` : `${round1(v)}`;
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];

  // ---------- 立体の投影と展開図（面ごとの頂点対応）----------
  const COS = 0.866, SIN = 0.5;

  // 底面は (x, y) 平面、高さは z。斜めから見た図に投影する
  function makeProjector(W, D, H) {
    const pad = 20;
    const k = Math.min(220 / ((W + D) * COS), 220 / ((W + D) * SIN + H));
    const ox = pad + D * COS * k, oy = pad + H * k;
    return (x, y, z) => [ox + (x - y) * COS * k, oy + (x + y) * SIN * k - z * k];
  }

  // 角柱：底面の多角形 V（最初の辺は x 軸上）、高さ h
  function prismModel(V, h, baseRight) {
    const n = V.length;
    const W = Math.max(...V.map((v) => v[0])), D = Math.max(...V.map((v) => v[1]));
    const P = makeProjector(W, D, h);
    const bot = V.map((v) => P(v[0], v[1], 0));
    const top = V.map((v) => P(v[0], v[1], h));
    const L = V.map((v, i) => {
      const w = V[(i + 1) % n];
      return Math.hypot(w[0] - v[0], w[1] - v[1]);
    });
    const sumL = L.reduce((x, y) => x + y, 0);
    const s = Math.min(200 / sumL, 200 / (h + 2 * D));
    const x0 = 50, y0 = 20 + D * s, yB = y0 + h * s;
    const X = [x0];
    for (let i = 0; i < n; i++) X.push(X[i] + L[i] * s);
    const faces = [
      { kind: 'base', right: baseRight, solid: bot, net: V.map((v) => [x0 + v[0] * s, yB + v[1] * s]) },
      { kind: 'base', right: baseRight, solid: top, net: V.map((v) => [x0 + v[0] * s, y0 - v[1] * s]) }
    ];
    const labels = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      faces.push({
        kind: 'side', right: [0, 1, 2, 3],
        solid: [bot[i], bot[j], top[j], top[i]],
        net: [[X[i], yB], [X[i + 1], yB], [X[i + 1], y0], [X[i], y0]]
      });
      labels.push({ text: `${round1(L[i])}cm`, solid: mid(bot[i], bot[j]), net: [(X[i] + X[i + 1]) / 2, (y0 + yB) / 2], anchor: 'middle' });
    }
    labels.push({ text: `${h}cm`, solid: mid(bot[0], top[0]), net: [x0 - 6, (y0 + yB) / 2], anchor: 'end' });
    return { faces, guides: [], labels };
  }

  // 円柱：円を N 角形で近似し、側面は N 個の帯に分ける
  function cylinderModel(r, h) {
    const V = Array.from({ length: NC }, (_, i) => {
      const t = (2 * Math.PI * i) / NC;
      return [r + r * Math.cos(t), r + r * Math.sin(t)];
    });
    const P = makeProjector(2 * r, 2 * r, h);
    const bot = V.map((v) => P(v[0], v[1], 0));
    const top = V.map((v) => P(v[0], v[1], h));
    const C = 2 * Math.PI * r;
    const s = Math.min(200 / C, 200 / (h + 4 * r));
    const x0 = 50, yTop = 20 + 2 * r * s, yBot = yTop + h * s;
    const cx = x0 + (C * s) / 2;
    const topC = [cx, yTop - r * s], botC = [cx, yBot + r * s];
    const circ = (c) =>
      V.map((_, i) => {
        const t = (2 * Math.PI * i) / NC;
        return [c[0] + r * s * Math.cos(t), c[1] + r * s * Math.sin(t)];
      });
    const faces = [
      { kind: 'base', solid: top, net: circ(topC) },
      { kind: 'base', solid: bot, net: circ(botC) }
    ];
    for (let i = 0; i < NC; i++) {
      const j = (i + 1) % NC;
      const xi = x0 + (C * s * i) / NC, xj = x0 + (C * s * (i + 1)) / NC;
      faces.push({
        kind: 'side',
        solid: [bot[i], bot[j], top[j], top[i]],
        net: [[xi, yBot], [xj, yBot], [xj, yTop], [xi, yTop]]
      });
    }
    const cTop = P(r, r, h);
    const guides = [{ solid: [cTop, top[0]], net: [topC, circ(topC)[0]] }];
    const labels = [
      { text: `r=${r}cm`, solid: mid(cTop, top[0]), net: [(topC[0] + circ(topC)[0][0]) / 2, topC[1] - 8], anchor: 'middle' },
      { text: `${h}cm`, solid: mid(bot[0], top[0]), net: [x0 - 6, (yTop + yBot) / 2], anchor: 'end' }
    ];
    return { faces, guides, labels };
  }

  // 円錐：底面の円（N角形近似）と、扇形の側面
  function coneModel(r, l) {
    const H = Math.sqrt(l * l - r * r);
    const V = Array.from({ length: NC }, (_, i) => {
      const t = (2 * Math.PI * i) / NC;
      return [r + r * Math.cos(t), r + r * Math.sin(t)];
    });
    const P = makeProjector(2 * r, 2 * r, H);
    const apex = P(r, r, H);
    const bot = V.map((v) => P(v[0], v[1], 0));
    const Th = (2 * Math.PI * r) / l; // 扇形の中心角（ラジアン）
    const R = 100; // 扇形の半径（母線の長さの表示量）
    const s = R / l;
    const rs = r * s;
    const C = [50, 20 + R];
    const arc = (i) => {
      const f = (Th * i) / NC;
      return [C[0] + R * Math.sin(f), C[1] - R * Math.cos(f)];
    };
    const circC = [C[0] + R + 25 + rs, C[1]];
    const circ = V.map((_, i) => {
      const t = (2 * Math.PI * i) / NC;
      return [circC[0] + rs * Math.cos(t), circC[1] + rs * Math.sin(t)];
    });
    const faces = [{ kind: 'base', solid: bot, net: circ }];
    for (let i = 0; i < NC; i++) {
      const j = (i + 1) % NC;
      faces.push({ kind: 'side', solid: [apex, bot[i], bot[j]], net: [C, arc(i), arc(i + 1)] });
    }
    const guides = [
      { solid: [apex, bot[0]], net: [C, arc(0)] },
      { solid: [P(r, r, 0), bot[0]], net: [circC, circ[0]] }
    ];
    const labels = [
      { text: `l=${l}cm`, solid: mid(apex, bot[0]), net: [C[0] - 10, (C[1] + arc(0)[1]) / 2], anchor: 'end' },
      { text: `r=${r}cm`, solid: mid(P(r, r, 0), bot[0]), net: [(circC[0] + circ[0][0]) / 2, circC[1] - 8], anchor: 'middle' }
    ];
    return { faces, guides, labels };
  }

  // 正四角錐：底面の正方形と、底面の各辺に付く4つの二等辺三角形
  function pyramidModel(a, l) {
    const H = Math.sqrt(Math.max(0, l * l - (a * a) / 4));
    const V = [[0, 0], [a, 0], [a, a], [0, a]];
    const P = makeProjector(a, a, H);
    const Cs = V.map((v) => P(v[0], v[1], 0));
    const apex = P(a / 2, a / 2, H);
    const s = 200 / (a + 2 * l);
    const X = 50 + l * s, Y = 20 + l * s;
    const N = V.map((v) => [X + v[0] * s, Y + v[1] * s]);
    const outward = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const faces = [{ kind: 'base', right: [0, 1, 2, 3], solid: Cs, net: N }];
    const apexNet = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const M = mid(N[i], N[j]);
      const An = [M[0] + outward[i][0] * l * s, M[1] + outward[i][1] * l * s];
      apexNet.push(An);
      faces.push({ kind: 'side', solid: [Cs[i], Cs[j], apex], net: [N[i], N[j], An] });
    }
    const guides = [{ solid: [apex, mid(Cs[0], Cs[1])], net: [apexNet[0], mid(N[0], N[1])] }];
    const labels = [
      { text: `${a}cm`, solid: mid(Cs[0], Cs[1]), net: [X + (a * s) / 2, Y + (a * s) / 2], anchor: 'middle' },
      { text: `l=${l}cm`, solid: mid(apex, mid(Cs[0], Cs[1])), net: [mid(apexNet[0], mid(N[0], N[1]))[0] - 8, mid(apexNet[0], mid(N[0], N[1]))[1]], anchor: 'end' }
    ];
    return { faces, guides, labels };
  }

  // 直角マーク（頂点 pts[i] の角を、隣の頂点への向きから描く）
  function rightMarks(pts, idxs) {
    if (!idxs) return '';
    const n = pts.length, z = 7;
    return idxs
      .map((i) => {
        const V = pts[i], Pp = pts[(i - 1 + n) % n], N = pts[(i + 1) % n];
        const unit = (q) => {
          const dx = q[0] - V[0], dy = q[1] - V[1], d = Math.hypot(dx, dy) || 1;
          return [dx / d, dy / d];
        };
        const u = unit(Pp), w = unit(N);
        const a = [V[0] + u[0] * z, V[1] + u[1] * z];
        const b = [a[0] + w[0] * z, a[1] + w[1] * z];
        const c = [V[0] + w[0] * z, V[1] + w[1] * z];
        return `<polyline points="${[a, b, c].map((q) => q.map((x) => x.toFixed(1)).join(',')).join(' ')}" class="rt"/>`;
      })
      .join('');
  }

  // t：0＝立体、1＝展開図。頂点を直線的に補間して描く
  function morphSvg(m, t, hl) {
    const L = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const polys = m.faces
      .map((f) => {
        const arr = f.solid.map((p, i) => L(p, f.net[i]));
        const pts = arr.map((v) => v.map((x) => x.toFixed(1)).join(',')).join(' ');
        return `<polygon class="face ${hl.includes(f.kind) ? 'hl' : ''}" points="${pts}"/>` + rightMarks(arr, f.right);
      })
      .join('');
    const guides = (m.guides || [])
      .map((g) => {
        const p = L(g.solid[0], g.net[0]), q = L(g.solid[1], g.net[1]);
        return `<polyline class="guide" points="${p.map((v) => v.toFixed(1)).join(',')} ${q.map((v) => v.toFixed(1)).join(',')}"/>`;
      })
      .join('');
    const texts = m.labels
      .map((l) => {
        const [x, y] = L(l.solid, l.net);
        const anchor = t < 0.5 ? 'middle' : l.anchor;
        return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle" class="lbl">${l.text}</text>`;
      })
      .join('');
    return `<svg viewBox="0 0 300 260" class="net-svg" role="img">${polys}${guides}${texts}</svg>`;
  }

  // ---------- 3択の作成 ----------
  // correct: { text, value, explain }
  // cands:   [{ text, value, msg }] 間違いの候補（msg は、その間違いの指摘）
  function makeStep(q, correct, cands, unit = 'cm²') {
    const seen = new Set([correct.value]);
    const pool = shuffle(cands.slice()).filter((c) => {
      if (seen.has(c.value)) return false;
      seen.add(c.value);
      return true;
    });
    if (pool.length < 2) throw new Error('間違いの候補が足りません');
    const opts = shuffle([
      { text: `${correct.text} ${unit}`, ok: true, msg: correct.explain },
      { text: `${pool[0].text} ${unit}`, ok: false, msg: pool[0].msg },
      { text: `${pool[1].text} ${unit}`, ok: false, msg: pool[1].msg }
    ]);
    return { q: `${q}（単位：${unit}）`, opts };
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
        morph: prismModel([[0, 0], [a, 0], [0, b]], h, [0]),
        final: `表面積 ${total} cm² ／ 容積 ${base * h} cm³`,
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
              { text: `${a} × ${b} × ${h} = ${a * b * h}`, value: a * b * h, msg: '底面積の2倍に高さを掛けた形です。側面積は、側面の面積をすべて足して求めます。' },
              { text: `${h} × ${c} = ${h * c}`, value: h * c, msg: '辺が1つだけでは、側面全体になりません。底面の周の長さは3辺の合計です。' }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base} × 2 + ${lat} = ${total}`, value: total, explain: '底面は上と下の2つあるので、2倍して側面積と足します。' },
            [
              { text: `${base} + ${lat} = ${base + lat}`, value: base + lat, msg: '底面は上と下の2つあります。1つ分だけ足りません。' },
              { text: `${base} × 3 + ${lat} = ${base * 3 + lat}`, value: base * 3 + lat, msg: '底面は2つです。3つではありません。' },
              { text: `${base} × 2 + ${h} × ${c} = ${base * 2 + h * c}`, value: base * 2 + h * c, msg: '側面積は3つの面の合計です。一部の面だけを使っています。' }
            ]),
          makeStep('容積（体積）はいくつですか？',
            { text: `${base} × ${h} = ${base * h}`, value: base * h, explain: '柱の容積は『底面積 × 高さ』です。底面を高さ分、積み上げたイメージです。' },
            [
              { text: `${base} × ${h} ÷ 3 = ${fmt(base * h / 3)}`, value: base * h / 3, msg: '÷3するのは錐のときです。柱はそのまま掛けます。' },
              { text: `${lat} × ${h} = ${lat * h}`, value: lat * h, msg: '容積は側面積ではなく、底面積に高さを掛けます。' },
              { text: `${base} + ${h} = ${base + h}`, value: base + h, msg: '容積は足し算ではなく、底面積 × 高さです。' }
            ], 'cm³')
        ]
      };
    },
    sq() {
      // 縦と横が違う長方形の底面にして、辺ごとの長さを区別できるようにする
      const a = rnd(2, 10);
      let b = rnd(2, 10);
      while (b === a) b = rnd(2, 10);
      const h = rnd(2, 12);
      const base = a * b;
      const lat = 2 * (a + b) * h;
      const total = base * 2 + lat;
      return {
        dims: [`底面は縦 ${a}cm、横 ${b}cm の長方形`, `高さ ${h}cm`],
        morph: prismModel([[0, 0], [a, 0], [a, b], [0, b]], h, [0, 1, 2, 3]),
        final: `表面積 ${total} cm² ／ 容積 ${base * h} cm³`,
        steps: [
          makeStep('底面積はいくつですか？',
            { text: `${a} × ${b} = ${base}`, value: base, explain: '長方形の面積は『縦 × 横』です。' },
            [
              { text: `(${a} + ${b}) × 2 = ${(a + b) * 2}`, value: (a + b) * 2, msg: 'それは底面の周の長さです。面積ではありません。' },
              { text: `${a} × ${b} × 2 = ${base * 2}`, value: base * 2, msg: '底面は1つ分の面積です。2倍するのは表面積を求めるときです。' },
              { text: `${a} + ${b} = ${a + b}`, value: a + b, msg: '面積は足し算ではなく、掛け算で求めます。' }
            ]),
          makeStep('側面積はいくつですか？',
            { text: `(${a} + ${b}) × 2 × ${h} = ${lat}`, value: lat, explain: `側面は4つの長方形です。横の長さは底面の周の長さ（縦${a}cm ＋ 横${b}cm を2回）、縦は高さ${h}cm です。` },
            [
              { text: `${a} × ${b} × ${h} = ${base * h}`, value: base * h, msg: 'それは立体の体積の式です。側面積は、側面の面積を足して求めます。' },
              { text: `(${a} + ${b}) × 2 + ${h} = ${(a + b) * 2 + h}`, value: (a + b) * 2 + h, msg: '周と高さを足しています。側面は、周と高さを掛けた長方形です。' },
              { text: `${a} × ${h} × 2 = ${a * h * 2}`, value: a * h * 2, msg: `縦と横がそれぞれ2つずつ、計4つの長方形があります。${b}cm の辺の分を忘れています。` }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base} × 2 + ${lat} = ${total}`, value: total, explain: '底面は上と下の2つあるので、2倍して側面積と足します。' },
            [
              { text: `${base} + ${lat} = ${base + lat}`, value: base + lat, msg: '底面は上と下の2つあります。1つ分だけ足りません。' },
              { text: `${base} × 4 + ${lat} = ${base * 4 + lat}`, value: base * 4 + lat, msg: '底面は2つです。4つではありません。' },
              { text: `${base} × 2 + ${h} × ${a} = ${base * 2 + h * a}`, value: base * 2 + h * a, msg: '側面は4つあります。1つ分だけでは足りません。' }
            ]),
          makeStep('容積（体積）はいくつですか？',
            { text: `${base} × ${h} = ${base * h}`, value: base * h, explain: '柱の容積は『底面積 × 高さ』です。底面を高さ分、積み上げたイメージです。' },
            [
              { text: `${base} × ${h} ÷ 3 = ${fmt(base * h / 3)}`, value: base * h / 3, msg: '÷3するのは錐のときです。柱はそのまま掛けます。' },
              { text: `${lat} × ${h} = ${lat * h}`, value: lat * h, msg: '容積は側面積ではなく、底面積に高さを掛けます。' },
              { text: `${base} + ${h} = ${base + h}`, value: base + h, msg: '容積は足し算ではなく、底面積 × 高さです。' }
            ], 'cm³')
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
        morph: cylinderModel(r, h),
        final: `表面積 ${total}π cm²（約 ${(total * 3.14).toFixed(1)} cm²）／ 容積 ${base * h}π cm³（約 ${(base * h * 3.14).toFixed(1)} cm³）`,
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
            ]),
          makeStep('容積（体積）はいくつですか？（πは付けたままで答えます）',
            { text: `${base}π × ${h} = ${base * h}π`, value: base * h, explain: '円柱の容積も『底面積 × 高さ』です。円の底面を高さ分、積み上げます。' },
            [
              { text: `${base}π × ${h} ÷ 3 = ${fmt(base * h / 3)}π`, value: base * h / 3, msg: '÷3するのは錐のときです。柱はそのまま掛けます。' },
              { text: `${lat}π × ${h} = ${lat * h}π`, value: lat * h, msg: '容積は側面積ではなく、底面積に高さを掛けます。' },
              { text: `${base}π + ${h}π = ${base + h}π`, value: base + h, msg: '容積は足し算ではなく、底面積 × 高さです。' }
            ], 'cm³')
        ]
      };
    },
    pyr() {
      const k = rnd(1, 2);
      const a = 6 * k;
      const height = 8 * k;
      const l = 10 * k;
      const base = a * a;
      const lat = 2 * a * l;
      const total = base + lat;
      return {
        dims: [`底面は一辺 ${a}cm の正方形`, `斜高（側面の三角形の高さ）${l}cm`, `立体の高さ ${height}cm`],
        morph: pyramidModel(a, l),
        final: `表面積 ${total} cm² ／ 容積 ${base * height / 3} cm³`,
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
              { text: `4 × (½ × ${l} × ${l}) = ${2 * l * l}`, value: 2 * l * l, msg: `三角形の底辺は、正方形の一辺（${a}cm）です。斜高（${l}cm）は高さに使います。` },
              { text: `${a} × ${l} = ${a * l}`, value: a * l, msg: '側面は三角形4つ分です。1つ分だけでは足りません。' }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base} + ${lat} = ${total}`, value: total, explain: '角錐の底面は1つだけなので、足すだけです。' },
            [
              { text: `${base} × 2 + ${lat} = ${base * 2 + lat}`, value: base * 2 + lat, msg: '角錐の底面は1つだけです。2倍はしません。' },
              { text: `${base} + ${a} × ${l} = ${base + a * l}`, value: base + a * l, msg: '側面積は三角形4つ分です。三角形1つ分の計算が不足しています。' },
              { text: `${base} + ${4 * lat} = ${base + 4 * lat}`, value: base + 4 * lat, msg: '側面積は、すでに4つ分を計算した値です。もう一度4倍してはいけません。' }
            ]),
          makeStep('容積（体積）はいくつですか？',
            { text: `${base} × ${height} ÷ 3 = ${base * height / 3}`, value: base * height / 3, explain: '錐の容積は『底面積 × 高さ ÷ 3』です。同じ底面・高さの柱の3分の1です。斜高ではなく立体の高さを使います。' },
            [
              { text: `${base} × ${height} = ${base * height}`, value: base * height, msg: 'それは柱の容積です。錐は÷3します。' },
              { text: `${base} × ${l} ÷ 3 = ${base * l / 3}`, value: base * l / 3, msg: '容積の高さは斜高ではなく、立体の高さです。' },
              { text: `${lat} × ${height} ÷ 3 = ${lat * height / 3}`, value: lat * height / 3, msg: '容積は側面積ではなく、底面積を使います。' }
            ], 'cm³')
        ]
      };
    },
    cone() {
      const k = rnd(1, 2);
      const r = 3 * k;
      const height = 4 * k;
      const l = 5 * k;
      const base = r * r;
      const lat = r * l;
      const total = base + lat;
      return {
        dims: [`底面の半径 ${r}cm`, `母線 ${l}cm`, `立体の高さ ${height}cm`],
        morph: coneModel(r, l),
        final: `表面積 ${total}π cm²（約 ${(total * 3.14).toFixed(1)} cm²）／ 容積 ${base * height / 3}π cm³（約 ${(base * height / 3 * 3.14).toFixed(1)} cm³）`,
        steps: [
          makeStep('底面積はいくつですか？（πは付けたままで答えます）',
            { text: `π × ${r}² = ${base}π`, value: base, explain: '底面は円なので、『π × 半径 × 半径』です。' },
            [
              { text: `2π × ${r} = ${2 * r}π`, value: 2 * r, msg: 'それは円周の長さです。面積は『π × 半径 × 半径』です。' },
              { text: `2π × ${r}² = ${2 * base}π`, value: 2 * base, msg: '円の面積は1つ分です。2倍はしません。' },
              { text: `π × ${r} = ${r}π`, value: r, msg: '半径は2回かけます。1回だけでは面積になりません。' }
            ]),
          makeStep('側面積はいくつですか？',
            { text: `π × ${r} × ${l} = ${lat}π`, value: lat, explain: '側面の展開図は扇形です。扇形の弧の長さは底面の円周（2π × 半径）で、半径は母線です。扇形の面積は『½ × 弧 × 半径』なので、π × 半径 × 母線 になります。' },
            [
              { text: `2π × ${r} × ${l} = ${2 * lat}π`, value: 2 * lat, msg: '扇形の面積は『½ × 弧 × 半径』です。2倍しすぎています。' },
              { text: `π × ${r}² × ${l} = ${base * l}π`, value: base * l, msg: '底面積に母線を掛けた形です。側面積は扇形の面積で求めます。' },
              { text: `π × ${l}² = ${l * l}π`, value: l * l, msg: `半径は底面の半径（${r}cm）です。母線（${l}cm）ではありません。` }
            ]),
          makeStep('表面積はいくつですか？',
            { text: `${base}π + ${lat}π = ${total}π`, value: total, explain: '底面は1つ、側面は扇形1つ分です。足すだけで求められます。' },
            [
              { text: `${base}π × 2 + ${lat}π = ${base * 2 + lat}π`, value: base * 2 + lat, msg: '円錐の底面は1つだけです。2倍はしません。' },
              { text: `${base}π + ${lat}π × 2 = ${base + lat * 2}π`, value: base + lat * 2, msg: '側面は扇形1つ分です。2倍はしません。' },
              { text: `${base}π + ${r}π = ${base + r}π`, value: base + r, msg: `側面積は母線（${l}cm）を使います。底面の半径だけでは足りません。` }
            ]),
          makeStep('容積（体積）はいくつですか？（πは付けたままで答えます）',
            { text: `${base}π × ${height} ÷ 3 = ${base * height / 3}π`, value: base * height / 3, explain: '円錐の容積は『底面積 × 高さ ÷ 3』です。同じ底面・高さの円柱の3分の1です。母線ではなく立体の高さを使います。' },
            [
              { text: `${base}π × ${height} = ${base * height}π`, value: base * height, msg: 'それは円柱の容積です。錐は÷3します。' },
              { text: `${base}π × ${l} ÷ 3 = ${base * l / 3}π`, value: base * l / 3, msg: '容積の高さは母線ではなく、立体の高さです。' },
              { text: `${lat}π × ${height} ÷ 3 = ${lat * height / 3}π`, value: lat * height / 3, msg: '容積は側面積ではなく、底面積を使います。' }
            ], 'cm³')
        ]
      };
    },
    sph() {
      const r = pick([3, 6, 9]);
      const total = 4 * r * r;
      return {
        dims: [`半径 ${r}cm`],
        net: '<p class="nonet">球は展開図にできないため、図の代わりに公式で考えます。</p>',
        final: `表面積 ${total}π cm²（約 ${(total * 3.14).toFixed(1)} cm²）／ 容積 ${4 * r * r * r / 3}π cm³（約 ${(4 * r * r * r / 3 * 3.14).toFixed(1)} cm³）`,
        steps: [
          makeStep('球の表面積はいくつですか？（πは付けたままで答えます）',
            { text: `4 × π × ${r}² = ${total}π`, value: total, explain: '球の表面積は、同じ半径の円の面積（πr²）の4つ分です。' },
            [
              { text: `4π × ${r} = ${4 * r}π`, value: 4 * r, msg: '半径は2乗します。1回だけかけるのは間違いです。' },
              { text: `2 × π × ${r}² = ${2 * r * r}π`, value: 2 * r * r, msg: '半球の表面積と混同しています。球は円の4つ分です。' },
              { text: `π × ${r}² = ${r * r}π`, value: r * r, msg: 'それは円の面積です。球は、その4つ分です。' }
            ]),
          makeStep('球の容積（体積）はいくつですか？（πは付けたままで答えます）',
            { text: `4/3 × π × ${r}³ = ${4 * r * r * r / 3}π`, value: 4 * r * r * r / 3, explain: '球の容積は『4/3 × π × 半径³』です。覚え方は『身の上に心配ある（4/3πr³）』です。' },
            [
              { text: `4 × π × ${r}² = ${total}π`, value: total, msg: 'それは球の表面積です。容積は半径を3回かけます。' },
              { text: `4/3 × π × ${r}² = ${fmt(4 * r * r / 3)}π`, value: 4 * r * r / 3, msg: '容積は半径³です。2乗では足りません。' },
              { text: `π × ${r}³ = ${r * r * r}π`, value: r * r * r, msg: '4/3を忘れています。『身の上に心配ある』です。' }
            ], 'cm³')
        ]
      };
    }
  };

  // ---------- 画面 ----------
  const state = { shape: 'tri', p: null, idx: 0, bad: [], ok: false, msg: '', t: 0, animating: false, hint: false };
  let morphAnim = null;

  const shapeName = (id) => SHAPES.find((s) => s.id === id).name;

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

  function renderNav() {
    document.getElementById('shape-nav').innerHTML = SHAPES.map(
      (s) => `<button class="pill ${s.id === state.shape ? 'on' : ''}" data-shape="${s.id}">${s.name}</button>`
    ).join('');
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

  function hintHtml() {
    if (!state.hint) return '';
    const all = FORMULA[state.shape];
    const lines = state.idx >= all.length ? all : [all[state.idx]];
    return `<div class="formula">${lines.map((l) => `<p>${l}</p>`).join('')}</div>`;
  }

  function render() {
    renderNav();
    const p = state.p;
    const box = document.getElementById('problem');
    const dims = `<ul class="dims">${p.dims.map((d) => `<li>${d}</li>`).join('')}</ul>${figureHtml(p)}`;
    const hintBtn = `<button class="btn" data-act="hint">${state.hint ? 'ヒントを隠す' : 'ヒント（公式）'}</button>`;

    if (state.idx >= p.steps.length) {
      box.innerHTML = `
        <h2 class="q">${shapeName(state.shape)}の答え</h2>
        ${dims}
        <p class="final">答え：${p.final}</p>
        ${hintHtml()}
        <div class="btns">${hintBtn}<button class="btn main" data-act="new">次の問題</button></div>`;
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
      <h2 class="q">${shapeName(state.shape)}　ステップ ${state.idx + 1} / ${p.steps.length}</h2>
      ${dims}
      <p class="qtext">${st.q}</p>
      <div class="choices">${choices}</div>
      ${hintHtml()}
      <p class="msg">${state.msg}</p>
      <div class="btns">
        ${state.ok ? '<button class="btn main" data-act="next">次へ</button>' : ''}
        ${hintBtn}
        <button class="btn" data-act="new">新しい問題</button>
      </div>`;
  }

  function newProblem() {
    cancelAnimationFrame(morphAnim);
    state.p = build(state.shape);
    state.idx = 0;
    state.bad = [];
    state.ok = false;
    state.msg = '';
    state.t = 0;
    state.animating = false;
    state.hint = false;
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
    if (act === 'hint') {
      state.hint = !state.hint;
      render();
    }
    if (act === 'new') newProblem();
    if (act === 'next') {
      state.idx += 1;
      state.bad = [];
      state.ok = false;
      state.msg = '';
      state.hint = false;
      render();
    }
  });

  newProblem();
})();
