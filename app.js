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

  // ---------- 展開図（おおよその形）----------
  const T = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" class="lbl">${s}</text>`;
  const R = (x, y, w, h, label) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="face"/>` + (label ? T(x + w / 2, y + h / 2, label) : '');
  const P = (pts) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" class="face"/>`;
  const wrap = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" class="net-svg" role="img">${inner}</svg>`;

  function netTri(a, b, c, h) {
    const pad = 20;
    const s = Math.min(220 / (a + b + c), 170 / (h + 2 * b));
    const x0 = pad, y0 = pad + b * s;
    const inner =
      R(x0, y0, a * s, h * s, `${a}`) +
      R(x0 + a * s, y0, b * s, h * s, `${b}`) +
      R(x0 + (a + b) * s, y0, c * s, h * s, `${c}`) +
      P([[x0, y0], [x0 + a * s, y0], [x0, y0 - b * s]]) +
      P([[x0, y0 + h * s], [x0 + a * s, y0 + h * s], [x0, y0 + h * s + b * s]]);
    return wrap((a + b + c) * s + 2 * pad, (h + 2 * b) * s + 2 * pad, inner);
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
    const R0 = 110;
    const s = R0 / l;
    const Rr = l * s;
    const cx = Rr + pad, cy = Rr + pad;
    const theta = (360 * r) / l;
    const rad = (theta * Math.PI) / 180;
    const p1 = [cx, cy - Rr];
    const p2 = [cx + Rr * Math.sin(rad), cy - Rr * Math.cos(rad)];
    const large = theta > 180 ? 1 : 0;
    const inner =
      `<path d="M ${cx} ${cy} L ${p1[0]} ${p1[1]} A ${Rr} ${Rr} 0 ${large} 1 ${p2[0]} ${p2[1]} Z" class="face"/>` +
      T(cx, cy - Rr / 2, `母線 ${l}`) +
      T(cx, cy - Rr * 0.85 + 14, '扇形');
    return wrap(2 * Rr + 2 * pad, 2 * Rr + 2 * pad, inner);
  }

  // ---------- 問題の生成 ----------
  // 答えは「整数」か「整数×π」になるように作る（分数や小数を避ける）
  const gens = {
    tri() {
      const [a, b, c] = pick(TRIPLES);
      const h = rnd(3, 12);
      const base = (a * b) / 2;
      const lat = h * (a + b + c);
      const total = base * 2 + lat;
      return {
        dims: [`底面は直角三角形（直角をはさむ辺 ${a}cm と ${b}cm、斜辺 ${c}cm）`, `高さ ${h}cm`],
        pi: false, answer: total,
        display: `${total} cm²`,
        steps: [
          { t: '底面積', f: `½ × ${a} × ${b} = ${base}`, why: '底面は直角三角形なので、『底辺 × 高さ ÷ 2』で求めます。' },
          { t: '側面積', f: `${h} × (${a} + ${b} + ${c}) = ${lat}`, why: '側面を切り開くと、横が『底面の周の長さ』、縦が『高さ』の長方形になります。' },
          { t: '表面積', f: `${base} × 2 + ${lat} = ${total}`, why: '底面は上と下の2つあるので、2倍して足します。' }
        ],
        net: netTri(a, b, c, h)
      };
    },
    sq() {
      const a = rnd(2, 10), h = rnd(2, 12);
      const base = a * a;
      const lat = 4 * a * h;
      const total = base * 2 + lat;
      return {
        dims: [`底面は一辺 ${a}cm の正方形`, `高さ ${h}cm`],
        pi: false, answer: total,
        display: `${total} cm²`,
        steps: [
          { t: '底面積', f: `${a} × ${a} = ${base}`, why: '正方形の面積は『一辺 × 一辺』です。' },
          { t: '側面積', f: `(${a} × 4) × ${h} = ${lat}`, why: '側面の横の長さは、底面の周の長さ（一辺の4つ分）になります。' },
          { t: '表面積', f: `${base} × 2 + ${lat} = ${total}`, why: '底面は上と下の2つあるので、2倍して足します。' }
        ],
        net: netSq(a, h)
      };
    },
    cyl() {
      const r = rnd(1, 8), h = rnd(1, 12);
      const base = r * r;
      const lat = 2 * r * h;
      const total = base * 2 + lat;
      return {
        dims: [`底面の半径 ${r}cm`, `高さ ${h}cm`],
        pi: true, answer: total,
        display: `${total}π cm²（π ≒ 3.14 として約 ${(total * 3.14).toFixed(1)} cm²）`,
        steps: [
          { t: '底面積', f: `π × ${r}² = ${base}π`, why: '円の面積は『π × 半径 × 半径』です。' },
          { t: '側面積', f: `2π × ${r} × ${h} = ${lat}π`, why: '側面を切り開くと、横が底面の円周（2π × 半径）、縦が高さの長方形になります。' },
          { t: '表面積', f: `${base}π × 2 + ${lat}π = ${total}π`, why: '底面は上と下の2つあるので、2倍して足します。' }
        ],
        net: netCyl(r, h)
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
        pi: false, answer: total,
        display: `${total} cm²`,
        steps: [
          { t: '底面積', f: `${a} × ${a} = ${base}`, why: '正方形の面積は『一辺 × 一辺』です。' },
          { t: '側面積', f: `4 × (½ × ${a} × ${l}) = ${lat}`, why: '側面は合同な二等辺三角形4つです。斜高は立体の高さではない点に注意してください。' },
          { t: '表面積', f: `${base} + ${lat} = ${total}`, why: '角錐の底面は1つだけなので、2倍はしません。' }
        ],
        net: netPyr(a, l)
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
        pi: true, answer: total,
        display: `${total}π cm²（π ≒ 3.14 として約 ${(total * 3.14).toFixed(1)} cm²）`,
        steps: [
          { t: '底面積', f: `π × ${r}² = ${base}π`, why: '底面は円なので、『π × 半径 × 半径』です。' },
          { t: '側面積', f: `π × ${r} × ${l} = ${lat}π`, why: '側面の展開図は扇形になります。扇形の面積は『½ × 弧の長さ × 半径』で、弧の長さは底面の円周 2π × ${r}、半径は母線 ${l} です。' },
          { t: '表面積', f: `${base}π + ${lat}π = ${total}π`, why: '底面は1つだけなので、足すだけです。' }
        ],
        net: netCone(r, l)
      };
    },
    sph() {
      const r = rnd(1, 10);
      const sq = r * r;
      const total = 4 * sq;
      return {
        dims: [`半径 ${r}cm`],
        pi: true, answer: total,
        display: `${total}π cm²（π ≒ 3.14 として約 ${(total * 3.14).toFixed(1)} cm²）`,
        steps: [
          { t: '表面積', f: `4 × π × ${r}² = ${total}π`, why: '球の表面積は、同じ半径の円の面積（πr²）の4つ分です。' }
        ],
        net: '<p class="nonet">球は展開図にできないため、図の代わりに公式で考えます。</p>'
      };
    }
  };

  // ---------- 画面 ----------
  const state = { shape: 'tri', p: null, input: '' };

  const shapeName = (id) => SHAPES.find((s) => s.id === id).name;

  function stepsHtml(p) {
    return `<ol class="steps">${p.steps
      .map((s) => `<li><strong>${s.t}</strong>：${s.f}<br><span class="why">${s.why}</span></li>`)
      .join('')}</ol><p class="final">答え：${p.display}</p>`;
  }

  function renderNav() {
    document.getElementById('shape-nav').innerHTML = SHAPES.map(
      (s) => `<button class="pill ${s.id === state.shape ? 'on' : ''}" data-shape="${s.id}">${s.name}</button>`
    ).join('');
  }

  function renderProblem() {
    const p = state.p;
    document.getElementById('problem').innerHTML = `
      <h2 class="q">${shapeName(state.shape)}の表面積を求めなさい</h2>
      <ul class="dims">${p.dims.map((d) => `<li>${d}</li>`).join('')}</ul>
      <div class="net">${p.net}</div>
      <div class="answer-row">
        <input id="ans" type="text" inputmode="decimal" autocomplete="off"
          placeholder="${p.pi ? 'π の前の数字' : '数字'}" value="">
        <span class="unit">${p.pi ? 'π cm²' : 'cm²'}</span>
      </div>
      ${p.pi ? '<p class="hint">例：答えが 66π cm² なら「66」と入力します。</p>' : ''}
      <div class="btns">
        <button class="btn main" data-act="check">答え合わせ</button>
        <button class="btn" data-act="steps">解説を見る</button>
        <button class="btn" data-act="next">次の問題</button>
      </div>
      <p class="msg" id="msg"></p>
      <div id="steps"></div>`;
  }

  function newProblem() {
    state.p = gens[state.shape]();
    renderNav();
    renderProblem();
  }

  function check() {
    const input = document.getElementById('ans');
    const v = input.value.replace(/[^0-9.]/g, '');
    const ok = v !== '' && Number(v) === state.p.answer;
    document.getElementById('msg').textContent = ok
      ? '✅ 正解です！ 解説で、公式の意味を確認しましょう。'
      : '❌ 違います。『解説を見る』で、どの面の計算がずれたか確認しましょう。';
    if (ok) document.getElementById('steps').innerHTML = stepsHtml(state.p);
  }

  document.addEventListener('click', (e) => {
    const shapeBtn = e.target.closest('[data-shape]');
    if (shapeBtn) {
      state.shape = shapeBtn.dataset.shape;
      newProblem();
      return;
    }
    const actBtn = e.target.closest('[data-act]');
    if (!actBtn || !state.p) return;
    const act = actBtn.dataset.act;
    if (act === 'next') newProblem();
    if (act === 'check') check();
    if (act === 'steps') document.getElementById('steps').innerHTML = stepsHtml(state.p);
  });

  newProblem();
})();
