// 部屋: 女の子の実寸（座高およそ80cm）を基準に組んだ一室。
// 絵は 1000 x 1120 の座標で描く。目の高さ（地平線）は y=499、消失点は (500, 499)。
// 1cm の長さは、女の子の位置で 5.1、机の手前で 4.4、本棚の前面で 4.0、奥の壁で 3.6。
function makeRoom({g, css, mix, clamp, smooth, rnd, glow, sound}) {
  const TAU = Math.PI * 2, hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const LINE = '#2b1d38', GX = 500, GY = 830;
  const WIN = {x: 372, y: 64, w: 560, h: 484};
  const SPINES = ['#a65a70', '#58877f', '#786ca3', '#bd9048', '#cfc3bb', '#56709c', '#9c4e48', '#889668'].map(hex);
  const state = {lamp: {k: 0, want: null}, pc: {k: 1, want: 1}, curtain: {k: 0, want: 0}, auto: null, cat: -99, cup: -99, book: null, spin: -99, hum: -99, notes: [], next: 0, doze: {k: 0}, cam: 0, push: 0, joy: 0, t: 0, real: 0};
  let U = 1, amb = [1, 1, 1], cam = 0, rim = [255, 255, 255], dark = 0, count = 0;
  const paths = new Map(), P = d => paths.get(d) || (paths.set(d, new Path2D(d)), paths.get(d));
  const C = (c, a = 1) => css((typeof c === 'string' ? hex(c) : c).map((v, i) => Math.min(255, v * amb[i])), a);
  const down = (y0, y1, a, b) => {const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, C(a)); q.addColorStop(1, C(b)); return q};
  const across = (x0, x1, a, b) => {const q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, C(a)); q.addColorStop(1, C(b)); return q};
  const paint = c => typeof c === 'string' && c[0] === '#' ? C(c) : Array.isArray(c) ? C(c) : c;
  // ひとつの形: 塗り → 内側の影 → 内側のふちの光 → 線
  const art = (d, color, {line = 2.2, shade = [], light = 0, shift = 5} = {}) => {
    const p = P(d); g.fillStyle = paint(color); g.fill(p);
    if (shade.length || light) {
      g.save(); g.clip(p);
      for (const [s, c, a = 1] of shade) {g.fillStyle = C(c, a); g.fill(P(s))}
      if (light) {g.globalCompositeOperation = 'screen'; g.translate(-shift, shift * .5); g.strokeStyle = css(rim, light); g.lineWidth = 9; g.stroke(p); g.globalCompositeOperation = 'source-over'}
      g.restore();
    }
    if (line) {g.strokeStyle = C(LINE, .85); g.lineWidth = line; g.lineJoin = 'round'; g.stroke(p)}
  };
  const pen = (d, color, w, a = 1) => {g.strokeStyle = C(color, a); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(P(d))};
  const box = (x, y, w, h, color, a = 1) => {g.fillStyle = Array.isArray(color) || color[0] === '#' ? C(color, a) : color; g.fillRect(x, y, w, h)};
  const slab = (x, y, w, h, color, line = 2) => {box(x, y, w, h, color); if (line) {g.strokeStyle = C(LINE, .8); g.lineWidth = line; g.strokeRect(x, y, w, h)}};
  const oval = (x, y, rx, ry, color, a = 1) => {g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = Array.isArray(color) || color[0] === '#' ? C(color, a) : color; g.fill()};
  const shadow = (x, y, rx, ry, a) => {const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(24,10,40,${a})`); q.addColorStop(.6, `rgba(24,10,40,${a * .6})`); q.addColorStop(1, 'rgba(24,10,40,0)'); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore()};
  const layer = (depth, draw) => {g.save(); g.translate(cam * depth, 0); draw(); g.restore()};
  const mirror = draw => {for (const m of [-1, 1]) {g.save(); g.scale(m, 1); draw(m); g.restore()}};
  const ease = (o, to, k = .1) => o.k += (to - o.k) * k;

  // ---- 壁と窓 ----
  function wall() {
    box(-40, -20, 1080, 930, down(0, 900, '#bfa7b6', '#a88fa5'));
    for (let i = 0; i < 19; i++) box(-40 + i * 58, -20, 2, 760, '#d3bfca', .35);
    box(-40, 742, 1080, 153, down(742, 895, '#cdbfc6', '#b5a4b2')); box(-40, 736, 1080, 9, '#ddd2d6'); box(-40, 745, 1080, 5, '#6b5670', .35);
    box(-40, 868, 1080, 27, '#d6cad0'); box(-40, 866, 1080, 3, '#6b5670', .35);
  }
  function floor(low, night) {
    box(-40, 895, 1080, 260, down(895, 1120, '#6b4540', '#8d5f4c'));
    g.save(); g.beginPath(); g.rect(-40, 895, 1080, 260); g.clip();
    g.strokeStyle = C('#432a33', .6); g.lineWidth = 2;
    for (let i = -16; i <= 16; i++) {g.beginPath(); g.moveTo(500 + i * 62, 895); g.lineTo(500 + i * 62 * 1.62, 1145); g.stroke()}
    for (let i = -16; i < 16; i++) for (const k of [rnd(i + 40), rnd(i + 90)]) {const z = 1 + .6 * k, y = 499 + 396 * z; g.beginPath(); g.moveTo(500 + i * 62 * z, y); g.lineTo(500 + (i + 1) * 62 * z, y); g.stroke(); if (rnd(i + 140) > .5) {g.fillStyle = C('#b47e60', .1); g.beginPath(); g.moveTo(500 + i * 62 * z, y); g.lineTo(500 + (i + 1) * 62 * z, y); g.lineTo(500 + (i + 1) * 62 * 1.62, 1145); g.lineTo(500 + i * 62 * 1.62, 1145); g.fill()}}
    // 磨いた床にうつる窓明かり
    const a = (.3 - .16 * night) * (1 - state.curtain.k);
    for (const x of [540, 790]) {g.save(); g.translate(x, 905); g.scale(170, 150); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, css(low, a)); q.addColorStop(.5, css(low, a * .45)); q.addColorStop(1, css(low, 0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore()}
    g.restore(); shadow(500, 900, 620, 22, .4);
    // 敷物
    oval(560, 1040, 400, 76, '#5d3f5c'); oval(560, 1035, 400, 76, '#8d6684'); g.strokeStyle = C('#c3a3b6', .7); g.lineWidth = 4; g.beginPath(); g.ellipse(560, 1035, 372, 67, 0, 0, TAU); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.ellipse(560, 1035, 356, 62, 0, 0, TAU); g.stroke();
  }
  function windowView(outside) {
    const {x, y, w, h} = WIN;
    box(x - 20, y - 16, w + 40, h + 26, '#d9ced2'); g.strokeStyle = C(LINE, .7); g.lineWidth = 2; g.strokeRect(x - 20, y - 16, w + 40, h + 26);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.save(); g.scale(1 / U, 1 / U); outside(state.view); g.restore();
    g.fillStyle = 'rgba(30,14,50,.28)'; g.fillRect(x, y, w, 9); g.fillRect(x, y, 7, h);
    g.fillStyle = 'rgba(255,255,255,.06)'; for (const k of [40, 330]) {g.beginPath(); g.moveTo(x + k + 90, y); g.lineTo(x + k + 150, y); g.lineTo(x + k + 10, y + h); g.lineTo(x + k - 50, y + h); g.fill()}
    g.restore();
    for (const [a, b, c, d] of [[x + w / 2 - 9, y, 18, h], [x, y + 150, w, 10]]) {box(a, b, c, d, '#d9ced2'); box(a, b, c > d ? c : 4, c > d ? 3 : d, '#f1e9ea', .8); g.strokeStyle = C(LINE, .55); g.lineWidth = 1.6; g.strokeRect(a, b, c, d)}
    slab(x - 38, y + h + 2, w + 76, 17, '#e0d6d9'); box(x - 38, y + h + 21, w + 76, 9, '#3b2548', .25);
  }
  function curtains(s) {
    const top = 44, low = 640, k = state.curtain.k;
    g.fillStyle = C('#6b4a44'); g.fillRect(316, 38, 668, 10); oval(314, 43, 12, 12, '#8a6153'); oval(986, 43, 12, 12, '#8a6153');
    for (const side of [1, -1]) {
      const from = side > 0 ? 326 : 976, w = 76 + 252 * k, n = 6, sway = Math.sin(s * .7) * 4 * (1 - k * .6), at = (i, b) => from + side * (w * i / n + (b ? sway * i / n + 5 : 0));
      g.beginPath(); g.moveTo(at(0), top); g.lineTo(at(n), top); g.bezierCurveTo(at(n) + side * 2, 250, at(n, 1) - side * 6, 450, at(n, 1), low);
      for (let i = n; i > 0; i--) g.quadraticCurveTo((at(i, 1) + at(i - 1, 1)) / 2, low + 13, at(i - 1, 1), low);
      g.closePath(); g.fillStyle = side > 0 ? across(from, from + w, '#5f5585', '#8a7fae') : across(from - w, from, '#8a7fae', '#675c8e'); g.fill();
      g.save(); g.clip();
      for (let i = 0; i < n; i++) {
        const q = g.createLinearGradient(at(i), 0, at(i + 1), 0); q.addColorStop(0, 'rgba(28,14,60,.42)'); q.addColorStop(.45, 'rgba(28,14,60,0)'); q.addColorStop(.75, 'rgba(255,240,255,.13)'); q.addColorStop(1, 'rgba(28,14,60,.1)');
        g.fillStyle = q; g.beginPath(); g.moveTo(at(i), top); g.lineTo(at(i + 1), top); g.lineTo(at(i + 1, 1), low + 20); g.lineTo(at(i, 1), low + 20); g.fill();
      }
      g.globalCompositeOperation = 'screen'; g.strokeStyle = css(rim, .4 * (1 - k)); g.lineWidth = 7; g.beginPath(); g.moveTo(at(n), top); g.bezierCurveTo(at(n) + side * 2, 250, at(n, 1) - side * 6, 450, at(n, 1), low); g.stroke();
      g.restore(); g.strokeStyle = C(LINE, .75); g.lineWidth = 2; g.beginPath(); g.moveTo(at(n), top); g.bezierCurveTo(at(n) + side * 2, 250, at(n, 1) - side * 6, 450, at(n, 1), low); for (let i = n; i > 0; i--) g.quadraticCurveTo((at(i, 1) + at(i - 1, 1)) / 2, low + 13, at(i - 1, 1), low); g.stroke();
    }
  }
  function garland(s, lamp) {
    const sag = x => 14 + 34 * Math.sin(Math.PI * (((x + 60) / 270) % 1));
    g.beginPath(); for (let x = -40; x <= 1040; x += 12) g.lineTo(x, sag(x)); g.strokeStyle = C('#3a2a40'); g.lineWidth = 2; g.stroke();
    for (let i = 0; i < 19; i++) {
      const x = 12 + i * 54, y = sag(x) + 9, on = lamp * (.78 + .22 * Math.sin(s * 1.3 + i * 2));
      if (on > .05) glow(g, x, y, 46, [255, 196, 120], .5 * on);
      g.beginPath(); g.ellipse(x, y, 5, 7, 0, 0, TAU); g.fillStyle = css(mix(hex('#b8a59c').map((v, j) => v * amb[j]), [255, 236, 190], on)); g.fill();
    }
  }
  function clock() {
    oval(156, 104, 50, 50, 'rgba(30,14,50,.3)'); oval(150, 98, 48, 48, '#5c4258'); oval(150, 98, 40, 40, '#e3d9d6');
    for (let i = 0; i < 12; i++) {const a = i * TAU / 12; g.strokeStyle = C(LINE, .7); g.lineWidth = i % 3 ? 1.5 : 3; g.beginPath(); g.moveTo(150 + Math.sin(a) * 34, 98 - Math.cos(a) * 34); g.lineTo(150 + Math.sin(a) * 38, 98 - Math.cos(a) * 38); g.stroke()}
    for (const [turn, len, w] of [[state.t / 12, 19, 4.5], [state.t % 1, 30, 3]]) {g.strokeStyle = C(LINE); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(150, 98); g.lineTo(150 + Math.sin(turn * TAU) * len, 98 - Math.cos(turn * TAU) * len); g.stroke()}
    oval(150, 98, 4, 4, '#a65a70');
  }

  // ---- 本棚（前面 x 8〜262、上端 y 219、右の側板が奥へ下がる） ----
  const TOP = 236, STEP = 138, books = [];
  for (let row = 0; row < 5; row++) {
    let x = 28;
    for (let i = 0; x < 240; i++) {
      const n = row * 40 + i, w = 11 + rnd(n) * 12;
      if ((row === 1 && x > 158) || (row === 2 && x > 88 && x < 160) || (row === 4 && x < 128)) {x += 12; continue}
      if (x + w > 244) break;
      books.push({x, w, row, h: 78 + rnd(n + 7) * 34, color: SPINES[Math.floor(rnd(n + 3) * 8)]}); x += w + 1;
    }
  }
  const base = row => TOP + (row + 1) * STEP - 14;
  function shelf(s, real) {
    shadow(200, 925, 200, 26, .5);
    art('M262 219 L287 247 L287 897 L262 939 Z', '#4a3038');
    art('M8 219 L262 219 L262 939 L8 939 Z', down(219, 939, '#8a5c4b', '#74493f'));
    for (let row = 0; row < 5; row++) {
      const y0 = TOP + row * STEP, y1 = base(row);
      box(24, y0, 222, y1 - y0, down(y0, y1, '#2c1c2a', '#4b3037'));
      box(24, y1 - (row > 1 ? 5 + row * 2 : 0), 222, row > 1 ? 5 + row * 2 : 0, '#7d5246');
    }
    books.forEach((b, i) => {
      const y = base(b.row), k = state.book && state.book.i === i ? clamp((real - state.book.t) / 1.8) : 1, up = k < 1 ? Math.sin(Math.PI * k) : 0;
      g.save(); g.translate(b.x + b.w / 2, y - up * 16); g.rotate(up * .13);
      box(-b.w / 2, -b.h, b.w, b.h, b.color); box(b.w * .16, -b.h, b.w * .34, b.h, '#1c0f2c', .3); box(-b.w / 2, -b.h, 2, b.h, '#ffeee0', .25);
      box(-b.w * .34, -b.h * .84, b.w * .62, 3, '#efe2cf', .75); box(-b.w * .34, -b.h * .76, b.w * .62, 1.6, '#efe2cf', .6); box(-b.w * .34, -b.h * .16, b.w * .62, 2.4, '#efe2cf', .45);
      g.strokeStyle = C(LINE, .7); g.lineWidth = 1.3; g.strokeRect(-b.w / 2, -b.h, b.w, b.h); g.restore();
    });
    // 上の棚板が落とす影
    for (let row = 0; row < 5; row++) {const y0 = TOP + row * STEP, q = g.createLinearGradient(0, y0, 0, y0 + 62); q.addColorStop(0, 'rgba(18,8,30,.62)'); q.addColorStop(1, 'rgba(18,8,30,0)'); g.fillStyle = q; g.fillRect(24, y0, 222, 62)}
    // くま、地球儀、収納箱
    g.save(); g.translate(202, base(1)); for (const m of [-1, 1]) {oval(m * 17, -72, 9, 9, '#7d5748'); oval(m * 21, -6, 12, 9, '#94694f')}
    oval(0, -24, 25, 25, '#94694f'); oval(0, -55, 23, 20, '#9f7357'); oval(0, -49, 10, 7, '#d0b195'); for (const m of [-1, 1]) oval(m * 9, -58, 2.4, 2.8, LINE); oval(0, -52, 3, 2.2, LINE); g.restore();
    g.save(); g.translate(124, base(2)); art('M-16 0 L16 0 L10 -7 L-10 -7 Z', '#a87c42', {line: 1.4}); pen('M22 -58 C30 -32 14 -12 0 -10', '#c0914d', 3.4); oval(-2, -38, 25, 25, '#4d6b96'); g.save(); g.beginPath(); g.arc(-2, -38, 25, 0, TAU); g.clip(); g.fillStyle = C('#79a083'); g.fill(P('M-22 -52 C-12 -62 0 -58 -2 -48 C-6 -40 -14 -34 -18 -40 Z M4 -36 C14 -42 22 -34 16 -24 C10 -16 4 -22 4 -36 Z')); oval(8, -26, 26, 26, 'rgba(20,10,50,.28)'); g.restore(); g.restore();
    slab(30, base(4) - 66, 92, 66, down(base(4) - 66, base(4), '#8d6478', '#6f4c63')); slab(62, base(4) - 44, 28, 8, '#cdbcc0', 1.2);
    g.globalCompositeOperation = 'screen'; box(8, 219, 254, 3, css(rim, .3)); g.globalCompositeOperation = 'source-over';
  }
  function cat(s, real) {
    // 本棚の上で丸くなる猫
    const awake = real - state.cat < 3, breath = 1 + Math.sin(s * 1.4) * .02, wag = Math.sin(s * (awake ? 5 : .8)) * (awake ? 12 : 5);
    g.save(); g.translate(150, 220);
    shadow(0, 0, 90, 8, .5);
    g.strokeStyle = C(LINE); g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(66, -16); g.bezierCurveTo(100, -10, 100, 20, 92 + wag, 58); g.stroke(); g.strokeStyle = C('#5b5068'); g.lineWidth = 13; g.stroke();
    g.save(); g.scale(1, breath);
    art('M-58 0 C-66 -24 -50 -46 -20 -52 C20 -60 66 -50 78 -22 C84 -8 78 0 68 0 Z', down(-56, 0, '#6b5f7a', '#4c4159'), {light: .45});
    pen('M30 0 C28 -16 40 -28 56 -26', LINE, 2, .6); art('M-46 0 C-48 -9 -40 -13 -26 -12 C-14 -12 -10 -6 -12 0 Z', '#7b6f8a', {line: 1.8}); g.restore();
    g.translate(-50, awake ? -48 : -34);
    art('M-29 -10 L-29 -37 L-12 -25 C-5 -28 5 -28 12 -25 L29 -37 L29 -10 C31 8 17 20 0 20 C-17 20 -31 8 -29 -10 Z', down(-34, 20, '#73678a', '#5a4f68'), {light: .4});
    g.fillStyle = C('#b08a9a', .8); g.fill(P('M-25 -17 L-25 -30 L-16 -23 Z M25 -17 L25 -30 L16 -23 Z')); oval(0, 9, 11, 7, '#cfc4c8');
    if (awake) for (const m of [-1, 1]) {oval(m * 12, -4, 5, 5.5, '#d8c069'); oval(m * 12, -4, 1.8, 5, LINE)} else {pen('M-18 -3 C-15 1 -9 1 -6 -3', LINE, 2.2); pen('M6 -3 C9 1 15 1 18 -3', LINE, 2.2)}
    art('M-3.4 4 L3.4 4 L0 7.6 Z', '#a65a70', {line: 0}); pen('M0 7.6 C-1 11 -5 11.5 -7 10 M0 7.6 C1 11 5 11.5 7 10', LINE, 1.4);
    pen('M-14 8 L-34 5 M-14 11 L-33 13 M14 8 L34 5 M14 11 L33 13', '#d8ccd4', 1, .5); g.restore();
  }
  function pendant(lamp) {
    box(303, -20, 3, 128, '#33243c');
    if (lamp > .02) glow(g, 304, 180, 200, [255, 190, 110], .3 * lamp);
    const a = mix(hex('#8a6a3c').map((v, i) => v * amb[i]), [255, 205, 120], lamp * .85), b = mix(hex('#6d5030').map((v, i) => v * amb[i]), [232, 156, 78], lamp * .8), q = g.createLinearGradient(0, 106, 0, 176);
    q.addColorStop(0, css(b)); q.addColorStop(1, css(a)); art('M292 106 L316 106 C322 122 352 138 360 174 L248 174 C256 138 286 122 292 106 Z', q);
    g.beginPath(); g.ellipse(304, 174, 56, 8, 0, 0, TAU); g.fillStyle = css(mix(hex('#4c3a3a').map((v, i) => v * amb[i]), [255, 240, 200], lamp)); g.fill(); g.strokeStyle = C(LINE, .6); g.lineWidth = 1.5; g.stroke();
  }

  // ---- 机と配信機材 ----
  function desk(s, sky) {
    const pc = state.pc.k, [top, low, far] = sky;
    // 奥の脚、足元の影、PC
    for (const x of [368, 972]) box(x, 664, 13, 242, '#3d2932');
    shadow(740, 940, 330, 34, .5);
    art('M938 768 L952 776 L952 930 L938 950 Z', '#2a2236'); slab(842, 768, 96, 182, down(768, 950, '#4d4560', '#373048'));
    slab(852, 780, 76, 150, '#1b1428', 1.6);
    [820, 888].forEach((y, i) => {
      const hue = mix([255, 130, 190], [120, 180, 255], .5 + .5 * Math.sin(s * .8 + i * 1.8));
      if (pc > .05) glow(g, 890, y, 78, hue, .5 * pc);
      g.strokeStyle = css(mix(hex('#4a4259').map((v, j) => v * amb[j]), hue, pc)); g.lineWidth = 4; g.beginPath(); g.arc(890, y, 27, 0, TAU); g.stroke(); g.lineWidth = 2.6;
      for (let b = 0; b < 7; b++) {const a = b * TAU / 7 + s * 4 * pc; g.beginPath(); g.moveTo(890 + Math.cos(a) * 7, y + Math.sin(a) * 7); g.quadraticCurveTo(890 + Math.cos(a + .25) * 16, y + Math.sin(a + .25) * 16, 890 + Math.cos(a + .75) * 24, y + Math.sin(a + .75) * 24); g.stroke()}
    });
    // 天板: 奥の縁 y640、手前の縁 y666
    art('M357 640 L1040 640 L1060 666 L330 666 Z', across(330, 1040, '#8a5e4d', '#a5745a')); slab(330, 666, 740, 17, down(666, 683, '#6e473f', '#543437'));
    box(330, 683, 740, 26, 'rgba(24,10,40,.3)');
    art('M334 683 L352 683 L352 981 L334 981 Z', across(334, 352, '#5a3b3a', '#7a5146'));
    pen('M420 652 L560 649 M640 656 L820 653 M700 646 L980 647', '#c08f70', 1.4, .35);
    // モニター
    oval(712, 648, 66, 7, '#2a2036'); box(702, 606, 20, 42, '#2f2640'); shadow(712, 655, 90, 7, .4);
    if (pc > .05) glow(g, 708, 532, 290, [140, 140, 255], .3 * pc * (.35 + .65 * dark));
    art('M572 450 H844 Q851 450 851 457 V605 Q851 612 844 612 H572 Q565 612 565 605 V457 Q565 450 572 450 Z', '#251c33');
    g.save(); g.beginPath(); g.rect(573, 458, 270, 143); g.clip(); g.fillStyle = C('#14101f'); g.fill(); g.globalAlpha = pc;
    box(573, 458, 270, 143, '#211a3d'); g.fillStyle = '#231c42'; g.fillRect(573, 458, 270, 143);
    const q = g.createLinearGradient(0, 464, 0, 566); q.addColorStop(0, css(mix(top, [120, 100, 210], .35))); q.addColorStop(1, css(mix(low, [255, 180, 190], .3))); g.fillStyle = q; g.fillRect(580, 465, 172, 101);
    g.save(); g.beginPath(); g.rect(580, 465, 172, 101); g.clip(); g.fillStyle = css(mix(far, [90, 70, 150], .35)); g.fill(P('M576 566 L576 536 C600 528 612 506 628 498 C644 506 652 528 668 530 C684 520 696 508 706 504 C724 514 738 534 756 540 L756 566 Z')); g.fillStyle = css(mix(far, [30, 20, 70], .6)); g.fill(P('M576 566 L576 552 C610 540 640 550 670 552 C700 554 730 546 756 554 L756 566 Z')); g.restore();
    const tint = (x, y, w, h, c) => {g.fillStyle = c; g.fillRect(x, y, w, h)};
    tint(586, 471, 40, 13, '#ee4a68'); g.beginPath(); g.arc(593, 477.5, 2.6, 0, TAU); g.fillStyle = '#fff'; g.fill(); tint(599, 475, 20, 5, '#fff'); tint(761, 465, 75, 101, 'rgba(255,255,255,.07)');
    g.save(); g.beginPath(); g.rect(761, 467, 75, 97); g.clip();
    for (let i = 0; i < 8; i++) {const pos = i - (s * .3) % 1, n = Math.floor(s * .3) + i, y = 468 + pos * 14.5; g.beginPath(); g.arc(770, y + 5, 3.8, 0, TAU); g.fillStyle = css(SPINES[n % 8].map(v => Math.min(255, v * 1.35))); g.fill(); tint(778, y + 1, 14 + rnd(n) * 12, 2.6, 'rgba(255,255,255,.45)'); tint(778, y + 6, 24 + rnd(n + 50) * 30, 3.2, 'rgba(255,255,255,.8)')}
    g.restore();
    for (let i = 0; i < 40; i++) {const v = 3 + 21 * Math.abs(Math.sin(s * 2.1 + i * .7) * Math.sin(s * 1.3 + i * .31)); tint(582 + i * 6.4, 596 - v, 4, v, css(mix([255, 140, 190], [130, 200, 255], i / 40)))}
    g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.05)'; g.fill(P('M690 458 L760 458 L690 601 L620 601 Z')); g.restore();
    slab(694, 440, 28, 11, '#2f2640', 1.4); if (pc > .5) {g.fillStyle = '#7cf0b0'; g.beginPath(); g.arc(708, 445.5, 2.2, 0, TAU); g.fill()}
    // リングライト
    oval(930, 650, 34, 5, '#2a2036'); box(927, 560, 6, 90, '#2f2640');
    if (pc > .05) glow(g, 930, 500, 170, [255, 232, 210], .34 * pc * (.3 + .7 * dark));
    g.lineWidth = 21; g.strokeStyle = C(LINE); g.beginPath(); g.arc(930, 500, 54, 0, TAU); g.stroke(); g.lineWidth = 16; g.strokeStyle = css(mix(hex('#bdb0b8').map((v, i) => v * amb[i]), [255, 247, 234], pc * .95)); g.stroke();
    // マイクとアーム
    slab(372, 634, 22, 14, '#2f2640', 1.4); pen('M383 636 L366 520 L424 474', LINE, 11); pen('M383 636 L366 520 L424 474', '#4d4460', 7); oval(366, 520, 8, 8, '#2f2640'); oval(424, 474, 6, 6, '#2f2640'); pen('M424 474 L430 486', '#4d4460', 4);
    g.save(); g.translate(433, 512); g.rotate(-.12); art('M-13 -20 C-13 -30 13 -30 13 -20 L13 12 C13 24 -13 24 -13 12 Z', across(-13, 13, '#3a3049', '#5b5170'), {light: .4}); pen('M-12 -2 L12 -2', '#8c80b8', 2); pen('M-11 -9 L11 -9 M-11 -15 L11 -15', LINE, 1.2, .6); g.restore();
    // 小さな鉢
    art('M341 636 L371 636 L367 660 L345 660 Z', across(341, 371, '#7d5048', '#a87060'));
    for (const d of ['M356 638 C344 624 336 612 326 608 C328 624 338 636 356 638 Z', 'M356 638 C352 618 352 600 358 586 C366 602 364 622 356 638 Z', 'M356 638 C366 626 376 618 386 616 C382 630 372 638 356 638 Z']) art(d, '#4f7d68', {line: 1.6});
  }

  // ---- 女の子 ----
  const KNIT = '#cabdc0', KNIT_D = '#8d7c97', FOLD = '#6d5c7c', SKIN = '#e6bba8', SKIN_D = '#b98583', HAIR = '#3f3350', HAIR_D = '#251c36', HAIR_L = '#75628c';
  const UPPER = 'M58 -283 C92 -281 114 -256 121 -216 C126 -184 137 -154 147 -127 C152 -110 143 -98 128 -99 C109 -101 99 -117 95 -139 C90 -170 90 -200 84 -228 Z';
  const TORSO = 'M-24 -302 C-34 -289 -62 -283 -84 -272 C-99 -261 -97 -220 -91 -180 C-87 -140 -84 -110 -88 -72 C-93 -42 -103 -20 -100 2 C-60 15 60 15 100 2 C103 -20 93 -42 88 -72 C84 -110 87 -140 91 -180 C97 -220 99 -261 84 -272 C62 -283 34 -289 24 -302 Z';
  const MANE = 'M0 -414 C38 -415 59 -388 58 -350 C57 -324 61 -304 69 -286 C73 -274 70 -264 62 -260 C59 -265 55 -269 51 -271 C49 -261 43 -254 35 -251 C31 -258 27 -262 23 -265 C19 -255 11 -249 1 -248 C-8 -252 -14 -258 -17 -265 C-22 -257 -30 -252 -38 -252 C-44 -257 -48 -264 -50 -271 C-54 -266 -59 -262 -64 -261 C-72 -266 -73 -275 -69 -287 C-61 -305 -57 -325 -58 -350 C-59 -388 -38 -415 0 -414 Z';
  function girl(s) {
    const doze = state.doze.k, joy = state.joy, busy = (1 - doze) * state.pc.k, breath = Math.sin(s * 1.2);
    // すね（座面の前側に下りる）とスリッパ
    mirror(() => {
      art('M26 6 C28 70 34 130 37 184 L67 184 C74 130 80 70 78 6 Z', across(26, 78, '#3d3752', '#575070'), {shade: [['M26 6 L46 6 C44 70 48 130 50 184 L37 184 Z', '#2a2440', .55]]});
      pen('M40 168 C48 172 58 172 66 167 M36 120 C44 124 50 124 56 121', '#231c36', 1.8, .5);
      art('M32 180 C25 198 26 214 35 219 C46 224 60 224 69 218 C77 211 77 196 71 180 Z', '#b9a9b2', {shade: [['M24 206 L80 206 L80 226 L24 226 Z', '#7d6c80', .7]]});
    });
    // マウスへのびる右の前腕。手は机の上
    const mx = Math.sin(s * .7) * 5 * busy, my = Math.sin(s * .53) * 1.5 * busy;
    g.save(); g.translate(mx, my);
    art('M182 -186 C184 -199 216 -201 219 -187 C220 -179 184 -177 182 -186 Z', '#d8ccd2', {line: 2});
    art('M168 -165 C165 -178 172 -188 185 -191 C194 -194 204 -194 208 -189 C210 -185 206 -182 200 -180 C203 -174 199 -166 192 -156 Z', SKIN, {line: 2, shade: [['M164 -166 C174 -176 188 -174 204 -181 L198 -150 L166 -156 Z', SKIN_D, .55]]});
    pen('M206 -186 C200 -187 195 -186 191 -184 M201 -181 C197 -182 193 -181 190 -179', SKIN_D, 1.6);
    g.restore();
    art('M110 -114 C124 -93 147 -92 158 -107 C169 -122 180 -136 191 -151 L165 -169 C150 -152 132 -136 116 -128 Z', KNIT, {shade: [['M106 -116 C126 -104 144 -104 156 -116 C168 -130 176 -142 184 -156 L200 -148 L150 -84 L108 -90 Z', KNIT_D, .85]], light: .55, shift: 2});
    art('M161 -169 L191 -149 L197 -158 L168 -179 Z', '#b3a3ae', {line: 2});
    // 胴
    g.save(); g.translate(0, -breath * .8);
    art(TORSO, down(-300, 10, KNIT, '#b3a2ae'), {line: 2.6, light: .5, shade: [
      ['M-110 -290 L-44 -290 C-66 -230 -52 -150 -62 -90 C-68 -50 -60 -20 -66 20 L-120 20 Z', KNIT_D, .62],
      ['M-100 -58 C-50 -38 40 -40 98 -70 L108 20 L-110 20 Z', KNIT_D, .5],
      ['M50 -236 C66 -200 60 -160 70 -118 C58 -146 48 -186 50 -236 Z', KNIT_D, .45]]});
    pen('M84 -96 C62 -88 44 -84 24 -84 M-86 -92 C-66 -82 -46 -78 -28 -79 M88 -60 C64 -48 38 -45 14 -47 M-90 -54 C-70 -45 -52 -42 -36 -43', FOLD, 2.2, .75);
    art('M-101 -15 C-60 -1 60 -1 101 -15 L100 3 C60 16 -60 16 -100 3 Z', '#9d8c9f', {line: 2}); for (let i = -9; i <= 9; i++) {const y = -5 + 5 * (1 - (i / 9) ** 2) - 7; g.strokeStyle = C(FOLD, .55); g.lineWidth = 1.4; g.beginPath(); g.moveTo(i * 10.4, y); g.lineTo(i * 10.3, y + 14); g.stroke()}
    // 二の腕。左はキーボードを打つので、わずかに動く
    mirror(m => {
      g.save(); g.translate(76, -262); g.rotate(m < 0 ? Math.max(0, Math.sin(s * 8)) * Math.max(0, Math.sin(s * .9)) * .012 * busy : mx * .0012); g.translate(-76, 262);
      art(UPPER, down(-283, -98, KNIT, '#baa9b4'), {line: 2.6, light: m > 0 ? .75 : 0, shade: m > 0
        ? [['M84 -240 C98 -200 100 -150 122 -112 L128 -90 L90 -100 L76 -230 Z', KNIT_D, .6], ['M100 -118 C118 -104 136 -108 150 -124 L156 -92 L104 -92 Z', KNIT_D, .7]]
        : [['M58 -290 L150 -290 L160 -90 L112 -90 C124 -130 108 -190 92 -240 Z', KNIT_D, .62], ['M100 -124 C118 -108 136 -110 150 -126 L156 -92 L104 -92 Z', FOLD, .4]]});
      pen('M98 -146 C108 -138 120 -136 131 -140 M102 -130 C112 -122 124 -121 137 -125 M92 -196 C98 -190 105 -188 112 -189', FOLD, 2.1, .75);
      if (m < 0) {g.save(); g.clip(P(UPPER)); g.globalCompositeOperation = 'screen'; g.strokeStyle = css(rim, .3); g.lineWidth = 6; g.stroke(P('M92 -281 C114 -256 121 -216 121 -216 C126 -184 137 -154 147 -127')); g.restore()}
      g.restore();
    });
    // 背に落ちたフード
    art('M-60 -286 C-74 -260 -54 -222 0 -214 C54 -222 74 -260 60 -286 C40 -302 -40 -302 -60 -286 Z', down(-296, -214, '#a393a4', KNIT), {line: 2.6, light: .45, shade: [['M-76 -290 L-34 -290 C-46 -262 -32 -236 -4 -214 L-60 -214 Z', KNIT_D, .6], ['M-50 -290 C-40 -252 40 -252 50 -290 L40 -300 L-40 -300 Z', '#4f4061', .75]]});
    pen('M0 -250 C1 -238 1 -226 0 -216 M-40 -250 C-32 -238 -22 -230 -12 -226 M42 -250 C35 -240 27 -233 18 -228', FOLD, 2, .7);
    // 頭。首を支点に動く
    const tilt = Math.sin(s * .42) * .022 * (1 - joy) + Math.sin(s * 3.2) * .05 * joy + doze * .13, late = Math.sin(s * .42 - .8) * .02 * (1 - joy) + Math.sin(s * 3.2 - 1) * .045 * joy;
    g.translate(0, -288); g.rotate(tilt); g.translate(0, 288 + Math.sin(s * 1.7) * 1.2 * (1 - doze) + doze * 7);
    g.save(); g.transform(1, 0, -late + tilt * .5, 1, (-late + tilt * .5) * 350, 0);
    g.save(); g.translate(3, 9); g.fillStyle = 'rgba(30,14,50,.3)'; g.fill(P(MANE)); g.restore();
    art(MANE, down(-414, -250, '#4a3d5e', HAIR), {line: 2.6, light: 0, shade: [
      ['M-80 -420 L-22 -420 C-46 -376 -34 -320 -46 -250 L-90 -250 Z', HAIR_D, .7],
      ['M-60 -300 C-30 -318 30 -318 64 -302 L80 -240 L-80 -240 Z', HAIR_D, .5],
      ['M8 -300 C14 -286 12 -270 22 -262 L34 -250 L0 -246 C-6 -262 2 -280 8 -300 Z', HAIR_D, .7],
      ['M44 -330 C44 -304 50 -286 50 -268 L38 -262 C40 -286 36 -306 44 -330 Z', HAIR_D, .6]]});
    pen('M4 -400 C-18 -384 -34 -350 -36 -312 C-37 -292 -44 -280 -49 -271 M4 -400 C-6 -374 -14 -340 -14 -306 C-14 -290 -16 -276 -17 -266 M5 -400 C14 -374 20 -340 20 -308 C20 -292 22 -278 23 -266 M6 -400 C28 -386 40 -352 42 -316 C43 -296 48 -282 51 -272', HAIR_D, 2.2, .85);
    pen('M4 -398 C0 -372 2 -336 4 -300 M5 -399 C22 -380 31 -348 32 -312 M3 -399 C-14 -376 -25 -346 -26 -310', HAIR_D, 1.2, .7);
    g.fillStyle = C(HAIR_L, .8); g.fill(P('M-42 -360 C-32 -376 -14 -383 4 -383 C22 -383 36 -376 44 -362 L39 -357 L35 -367 L28 -350 L21 -371 L11 -353 L3 -373 L-8 -351 L-15 -371 L-25 -353 L-31 -366 L-37 -352 Z'));
    g.save(); g.clip(P(MANE)); g.globalCompositeOperation = 'screen'; g.strokeStyle = css(rim, .75); g.lineWidth = 7; g.lineCap = 'round'; g.stroke(P('M46 -392 C60 -374 58 -340 58 -330 C58 -312 62 -300 69 -286 C71 -278 69 -270 66 -264')); g.restore();
    pen('M-30 -300 C-32 -288 -34 -276 -40 -264', HAIR_L, 1.8, .6);
    g.restore();
    // ヘッドホン
    pen('M-60 -350 C-64 -441 64 -441 60 -350', LINE, 15); pen('M-60 -350 C-64 -441 64 -441 60 -350', '#51476a', 11); pen('M-8 -416 C22 -417 46 -402 55 -372', '#9a8fb4', 2.6, .85);
    mirror(m => {
      art('M50 -375 C66 -383 80 -370 80 -346 C80 -322 66 -311 50 -319 Z', across(50, 80, '#3a3150', '#665a82'), {line: 2.4, light: m > 0 ? .8 : .25, shift: m > 0 ? 3 : -3}); pen('M70 -362 C75 -352 75 -340 70 -331', '#c96b8c', 3.6);
      if (state.pc.k > .05) glow(g, 73, -346, 34, [255, 130, 175], .4 * state.pc.k * (.3 + .7 * dark));
    });
    g.restore();
    if (doze > .3) for (let i = 0; i < 3; i++) {
      const k = (s * .16 + i / 3) % 1; g.fillStyle = css([235, 230, 255], .8 * doze * Math.sin(Math.PI * k)); g.font = `${Math.round(22 + 20 * k)}px "Zen Maru Gothic",sans-serif`; g.fillText('z', 84 + 40 * k + Math.sin(k * 6) * 8, -396 - 90 * k);
    }
    // ハミングの音符
    state.notes = state.notes.filter(n => state.real - n.t < 4.2);
    for (const n of state.notes) {
      const k = (state.real - n.t) / 4.2; if (k <= 0) continue;
      const q = (13 + 4 * rnd(n.id)) * Math.min(1, k * 7), side = n.id % 2 ? 1 : -1;
      g.save(); g.translate(side * (92 + 70 * k + 26 * rnd(n.id + 5)) + Math.sin(k * 7 + n.id) * 14, -372 - 200 * k); g.rotate(Math.sin(k * 6 + n.id) * .2); g.globalAlpha = Math.min(1, (1 - k) * 2.2);
      const mark = (color, w) => {
        g.fillStyle = g.strokeStyle = color; g.lineCap = g.lineJoin = 'round'; g.lineWidth = q * .24 + w * 2;
        const head = hx => {g.beginPath(); g.ellipse(hx, 0, q * .62 + w, q * .46 + w, -.35, 0, TAU); g.fill()}; head(0);
        g.beginPath(); g.moveTo(q * .55, -q * .1); g.lineTo(q * .55, -q * 2.2);
        if (n.id % 3) {g.quadraticCurveTo(q * .8, -q * 1.5, q * 1.45, -q * 1.15); g.stroke()} else {g.lineTo(q * 2.25, -q * 2.55); g.lineTo(q * 2.25, -q * .45); g.stroke(); head(q * 1.7)}
      };
      mark('rgba(40,24,60,.6)', 3); mark(css([[255, 232, 165], [255, 186, 206], [172, 232, 212]][n.id % 3]), 0); g.restore();
    }
  }
  function seat(s, real) {
    const k = clamp((real - state.spin) / 2.4), swing = Math.sin(k * TAU * 2) * (1 - k);
    g.save(); g.translate(GX, GY); shadow(0, 216, 170, 28, .62);
    g.save(); g.translate(0, 120); g.rotate(swing * .022); g.translate(0, -120);
    girl(s);
    // 座面と、腰だけを支える小さな背もたれ
    art('M-112 -8 C-120 13 -106 27 -80 28 L80 28 C106 27 120 13 112 -8 C70 8 -70 8 -112 -8 Z', down(-8, 28, '#51476a', '#2e2640'), {light: .35});
    art('M-10 -40 L10 -40 L13 14 L-13 14 Z', '#2e2640');
    art('M-80 -88 C-82 -101 -73 -107 -60 -108 C-20 -113 20 -113 60 -108 C73 -107 82 -101 80 -88 L74 -42 C72 -32 65 -29 56 -28 C20 -24 -20 -24 -56 -28 C-65 -29 -72 -32 -74 -42 Z', down(-112, -24, '#5a5074', '#373049'), {line: 2.6, light: .6, shade: [['M-90 -120 L-46 -120 C-58 -80 -50 -50 -54 -20 L-90 -20 Z', '#241c36', .45]]});
    pen('M-62 -98 C-20 -102 20 -102 62 -98 M-66 -42 C-20 -36 20 -36 66 -42', '#1f1730', 1.6, .6);
    g.restore();
    // 支柱と五本脚
    slab(-9, 28, 18, 118, across(-9, 9, '#2a2239', '#5b5170')); slab(-14, 28, 28, 14, '#2e2640', 1.6);
    for (const d of ['M-8 146 L-122 196 L-118 206 L4 168 Z', 'M8 146 L122 196 L118 206 L-4 168 Z', 'M-10 150 L-66 214 L-54 218 L6 166 Z', 'M10 150 L66 214 L54 218 L-6 166 Z']) art(d, '#3a3150', {line: 2});
    for (const [x, y] of [[-118, 210], [118, 210], [-58, 226], [58, 226]]) {oval(x, y, 12, 11, LINE); oval(x + 1.5, y - 1.5, 7, 6.5, '#4f4664')}
    g.restore();
  }

  // ---- 手前のテーブル ----
  function table(s, real) {
    const pour = real - state.cup, more = pour < 6 ? Math.sin(Math.PI * clamp(pour / 6)) : 0;
    shadow(130, 1120, 330, 40, .6);
    for (const d of ['M-40 1010 L-8 1010 L-30 1140 L-52 1140 Z', 'M282 1010 L314 1010 L330 1140 L306 1140 Z']) art(d, '#40272e');
    oval(130, 1006, 293, 52, LINE); g.beginPath(); g.ellipse(130, 1004, 291, 51, 0, 0, TAU); g.fillStyle = across(-160, 420, '#4e3035', '#7b5044'); g.fill();
    g.beginPath(); g.ellipse(130, 990, 291, 51, 0, 0, TAU); g.fillStyle = across(-160, 420, '#7a5046', '#b07b5f'); g.fill(); g.strokeStyle = C(LINE, .7); g.lineWidth = 2; g.stroke();
    g.save(); g.clip(); pen('M-150 978 C0 966 260 966 410 980 M-160 996 C0 990 220 992 420 1000 M-130 1014 C20 1012 230 1014 390 1016', '#5c3a38', 1.6, .4); g.globalCompositeOperation = 'screen'; g.fillStyle = css(rim, .1); g.beginPath(); g.ellipse(330, 966, 130, 26, 0, 0, TAU); g.fill(); g.restore();
    // 開いた本
    g.save(); g.translate(46, 0);
    shadow(66, 1006, 96, 12, .45);
    art('M66 1000 C46 988 10 986 -20 992 L-32 1008 C0 1002 42 1004 64 1016 Z', '#d8ccc4', {shade: [['M66 1000 C56 994 46 991 34 989 L30 1003 C44 1005 56 1010 64 1016 Z', '#8f7f92', .5]]}); art('M66 1000 C86 988 122 986 152 991 L164 1006 C132 1001 90 1004 64 1016 Z', '#e4dad1');
    pen('M-14 996 C10 992 34 994 50 1000 M-18 1001 C6 997 34 999 52 1006 M82 1000 C100 994 124 993 146 996 M82 1006 C102 999 128 998 150 1001', '#8f7f92', 1.4, .7);
    g.restore();
    // コーヒー
    shadow(262, 994, 74, 13, .5); oval(256, 988, 58, 10.5, LINE); oval(256, 987, 56, 9.5, '#bfb0b6'); oval(256, 985, 40, 6, '#95858f');
    pen('M286 934 C316 928 318 966 284 968', LINE, 13); pen('M286 934 C316 928 318 966 284 968', '#cdbfc2', 8.5);
    art('M220 918 L292 918 C293 948 288 972 274 984 C266 988 246 988 238 984 C224 972 219 948 220 918 Z', across(220, 292, '#9c8b9b', '#e6dcd9'), {light: .4, shade: [['M216 914 L244 914 C240 944 246 970 254 990 L226 990 Z', '#6f5e78', .35]]});
    oval(256, 918, 36, 7.5, LINE); oval(256, 918, 34, 6.4, '#d5c9ca'); oval(256, 919.4, 30, 5, '#4b2a28'); oval(262, 919, 14, 2, '#8a5a44', .7);
    g.fillStyle = C('#a65a70'); g.fill(P('M258 964 C244 954 242 942 250 940 C254 939 257 942 258 945 C259 942 263 939 267 940 C274 942 272 954 258 964 Z'));
    // クッキーの皿
    shadow(366, 992, 48, 8, .4); oval(358, 988, 44, 8, LINE); oval(358, 986.6, 42, 7, '#b9abb2');
    for (const [x, y] of [[344, 983], [372, 983], [358, 976]]) {oval(x, y + 2.4, 17, 5.4, LINE); oval(x, y + 1.6, 16, 5, '#865640'); oval(x, y, 16, 4.6, '#b98358'); for (let i = 0; i < 4; i++) oval(x - 9 + i * 6, y + (i % 2 ? 1 : -1.2), 1.7, 1, '#4b2a28')}
    // 湯気: 細い帯がほどけて消える
    for (let i = 0; i < 3; i++) {
      const h = 88 + 60 * more, q = g.createLinearGradient(0, 912, 0, 912 - h), a = (.24 + .22 * more) * (.7 + .3 * Math.sin(s * .8 + i * 2)); q.addColorStop(0, css([255, 250, 255], 0)); q.addColorStop(.3, css([255, 250, 255], a)); q.addColorStop(1, css([255, 250, 255], 0));
      g.strokeStyle = q; g.lineWidth = 8 + i * 2; g.lineCap = 'round'; g.beginPath();
      for (let k = 0; k <= 16; k++) g.lineTo(244 + i * 12 + Math.sin(k * .42 - s * 1.1 + i * 1.7) * (3 + k * .9), 912 - h * k / 16);
      g.stroke();
    }
  }

  // ---- 光 ----
  function light(s, low, night, dusk, lamp) {
    const open = 1 - state.curtain.k, pc = state.pc.k, all = () => g.fillRect(-40, -40, 1080, 1200);
    const pool = (x, y, r, color, a) => {if (a < .01) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, css(color, a)); q.addColorStop(.45, css(color, a * .4)); q.addColorStop(1, css(color, 0)); g.fillStyle = q; all()};
    g.save(); g.globalCompositeOperation = 'multiply';
    let q = g.createRadialGradient(620, 420, 260, 580, 520, 900); q.addColorStop(0, '#ffffff'); q.addColorStop(.45, css(mix([230, 216, 236], [206, 194, 230], night))); q.addColorStop(1, css(mix([126, 98, 148], [84, 72, 134], night))); g.fillStyle = q; all();
    g.globalCompositeOperation = 'screen';
    const sun = mix(low, [255, 244, 222], .35), a = (.26 * (1 - night) + .2 * dusk + .08 * night) * open;
    for (const [x, w] of [[384, 250], [666, 250]]) {
      q = g.createLinearGradient(x + 200, 120, x - 180, 1060); q.addColorStop(0, css(sun, 0)); q.addColorStop(.36, css(sun, a * .1)); q.addColorStop(.62, css(sun, a * .6)); q.addColorStop(1, css(sun, 0));
      g.fillStyle = q; g.beginPath(); g.moveTo(x, 90); g.lineTo(x + w, 90); g.lineTo(x + w - 270, 1100); g.lineTo(x - 390, 1100); g.fill();
    }
    pool(280, 240, 480, [255, 164, 84], .44 * lamp); pool(304, 190, 130, [255, 220, 160], .42 * lamp);
    pool(708, 560, 400, [110, 124, 255], .3 * pc * (.2 + .8 * night)); pool(890, 855, 170, [255, 110, 190], .2 * pc * (.3 + .7 * night));
    for (let i = 0; i < 24; i++) {
      const k = (rnd(i + 11) + s * .007 * (.5 + rnd(i + 31))) % 1, tw = .5 + .5 * Math.sin(s * .8 + i * 2.3);
      g.fillStyle = css(mix(sun, [255, 210, 150], lamp * .6), (.1 + .6 * Math.max(a, .3 * lamp)) * tw); g.beginPath(); g.arc(100 + 640 * rnd(i + 51) + Math.sin(s * .2 + i) * 20, 960 - 700 * k, 1.6 + rnd(i + 71) * 2.2, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'soft-light'; g.fillStyle = css(mix(mix([255, 236, 210], [255, 132, 100], dusk), [64, 82, 210], night), .15 + .14 * dusk + .14 * night * (1 - .4 * lamp)); all();
    g.restore();
  }

  function draw({t, s, real, P: sky, w, h, night, asleep, music, outside}) {
    U = w / 1000; state.t = t; state.real = real; dark = night;
    const low = sky[1], dusk = clamp(smooth(16, 18, t) * (1 - smooth(18.6, 20, t)) + .7 * smooth(4.5, 6, t) * (1 - smooth(7, 9, t)));
    const auto = asleep ? 0 : t > 12 ? smooth(16.8, 18.6, t) * (1 - smooth(23.1, 23.9, t)) : 0;
    if (state.auto !== auto > .5) {state.auto = auto > .5; state.lamp.want = null}
    ease(state.lamp, state.lamp.want ?? auto); ease(state.pc, asleep ? 0 : state.pc.want); ease(state.curtain, state.curtain.want); ease(state.doze, asleep ? 1 : 0, .02);
    state.joy += ((!asleep && real - state.hum < 4 ? 1 : 0) - state.joy) * .08;
    if (asleep) state.notes = [];
    else if (music && state.pc.want && real > state.next) {if (state.next) sing(real, 2); state.next = real + 13 + 6 * rnd(Math.floor(real))}
    state.push *= .94; state.cam += (state.push - state.cam) * .12; cam = (Math.sin(s * .16) * 1.4 + state.cam) * 2.6;
    const lamp = state.lamp.k;
    amb = mix([1.04, 1.02, 1], [1.06, .86, .8], dusk); amb = mix(amb, [.4, .4, .64], night);
    amb = amb.map(v => v * (1 - .2 * state.curtain.k * (1 - night))); amb = mix(amb, [1, .84, .72], lamp * .36 * Math.max(night, dusk * .4, state.curtain.k * .6));
    rim = mix(mix(low, [255, 248, 236], .45), [150, 176, 255], night * state.pc.k);
    // 窓の外は湖畔と同じ景色。奥ほどゆっくり動く
    const k = .66; state.view = {x: (322 - cam * .8) * U, y: -42 * U, k};
    g.save(); g.scale(U, U);
    layer(.5, () => {wall(); clock(); floor(low, night); windowView(outside)});
    layer(1, () => {curtains(s); garland(s, lamp)});
    layer(1.6, () => {shelf(s, real); cat(s, real); pendant(lamp)});
    layer(2, () => desk(s, sky));
    layer(2.8, () => seat(s, real));
    layer(4.4, () => table(s, real));
    light(s, low, night, dusk, lamp);
    g.restore();
  }

  const sing = (real, n) => {for (let i = 0; i < n && state.notes.length < 16; i++) state.notes.push({t: real + i * .42, id: count++})};
  // さわった場所の仕掛けを動かす。窓の外なら景色側の座標を返す
  function touch(px, py, real) {
    const x = px / U, y = py / U, hit = (a, b, c, d) => x > a && x < c && y > b && y < d, curtain = 76 + 252 * state.curtain.k;
    if (hit(-10, 890, 410, 1060)) {state.cup = real; sound.chime(.1)}
    else if (hit(352, 410, 655, 735) && Math.abs(x - GX) < (y < 560 ? 85 : 155)) {state.hum = real; sing(real, 6); sound.hum()}
    else if (hit(375, 735, 625, 1070)) {state.spin = real; sound.knock()}
    else if (hit(565, 440, 855, 640) || hit(835, 760, 955, 955) || hit(866, 430, 995, 640)) {state.pc.want = 1 - state.pc.want; sound.knock()}
    else if (hit(50, 140, 245, 222)) {state.cat = real; sound.chime(.07)}
    else if (hit(245, -10, 362, 215) || y < 40) {state.lamp.want = state.lamp.k > .5 ? 0 : 1; sound.knock()}
    else if (hit(0, 219, 290, 940)) {
      const row = clamp(Math.floor((y - TOP) / STEP), 0, 4), near = books.map((b, i) => [b.row === row ? Math.abs(b.x + b.w / 2 - x) : 999, i]).sort((a, b) => a[0] - b[0])[0];
      state.book = {i: near[1], t: real}; sound.knock();
    }
    else if (y < 650 && ((x > 320 && x < 332 + curtain) || (x > 970 - curtain && x < 990))) {state.curtain.want = 1 - state.curtain.want; sound.knock()}
    else if (hit(WIN.x, WIN.y, WIN.x + WIN.w, WIN.y + WIN.h)) return {x: (px - state.view.x) / state.view.k, y: (py - state.view.y) / state.view.k};
    return null;
  }
  const push = d => {state.push = clamp(state.push + d * .25, -4, 4)};
  return {draw, touch, push};
}
