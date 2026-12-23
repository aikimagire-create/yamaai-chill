// 部屋: 横長の一室。絵は 1600 x 900 の座標で描き、横に長い画面では左右に 200 ずつ広く見える。
// 目の高さは床から 110cm（y=370）、消失点は (800, 370)。1cm は奥の壁で 3.0、机で 3.6、椅子で 4.2、手前のテーブルで 4.8。
// 光の作り方: 家具を昼の色で描く → 小さな「光の地図」を掛けて暗くし、灯りの届く所だけ色を戻す → 光るものを重ねる。
function makeRoom({g: screen, css, mix, clamp, smooth, rnd, glow, sound}) {
  const TAU = Math.PI * 2, hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const LINE = '#1f1630', VX = 800, VY = 370, X0 = -260, SPAN = 2120;
  const WIN = {x: 500, y: 58, w: 740, h: 382}, PANES = [[500, 178], [692, 356], [1062, 178]];
  const SPINES = ['#b0627a', '#5f948b', '#8074ad', '#c79a55', '#d8cdc4', '#5d78a8', '#a9564f', '#94a27a'].map(hex);
  const sw = (k, want = null) => ({k, want});
  const state = {lamp: sw(0), fairy: sw(0), candle: sw(0), pc: sw(1), curtain: sw(0, 0), auto: null, cat: -99, cup: -99, spin: -99, book: null, cam: 0, push: 0, t: 0, real: 0, key: 0, at: -99};
  const make = () => {const c = document.createElement('canvas'); return c.getContext('2d')};
  const body = make(), mask = make(), map = make(), baked = {};
  let g = screen, U = 1, ox = 0, oy = 0, Z = 0, cam = 0, view = null;
  const paths = new Map(), P = d => paths.get(d) || (paths.set(d, new Path2D(d)), paths.get(d));
  const C = (c, a = 1) => css(typeof c === 'string' ? hex(c) : c, a);
  const ramp = (x0, y0, x1, y1, ...cs) => {const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), typeof c === 'string' && c[0] === '#' ? C(c) : c)); return q};
  const down = (y0, y1, ...cs) => ramp(0, y0, 0, y1, ...cs), across = (x0, x1, ...cs) => ramp(x0, 0, x1, 0, ...cs);
  // ひとつの形: 塗り → 内側の影や光 → 線
  const art = (d, fill, {line = 2, on = []} = {}) => {
    const p = P(d); g.fillStyle = fill; g.fill(p);
    if (on.length) {g.save(); g.clip(p); for (const [s, c, a = 1] of on) {g.fillStyle = C(c, a); g.fill(P(s))} g.restore()}
    if (line) {g.strokeStyle = C(LINE, .85); g.lineWidth = line; g.lineJoin = 'round'; g.stroke(p)}
  };
  const pen = (d, color, w, a = 1) => {g.strokeStyle = C(color, a); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(P(d))};
  const box = (x, y, w, h, fill) => {g.fillStyle = fill; g.fillRect(x, y, w, h)};
  const slab = (x, y, w, h, fill, line = 1.8) => {box(x, y, w, h, fill); g.strokeStyle = C(LINE, .8); g.lineWidth = line; g.strokeRect(x, y, w, h)};
  const oval = (x, y, rx, ry, fill) => {g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = fill; g.fill()};
  const pool = (x, y, rx, ry, color, a) => {if (a < .004) return; const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, css(color, a)); q.addColorStop(.4, css(color, a * .48)); q.addColorStop(.7, css(color, a * .14)); q.addColorStop(1, css(color, 0)); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore()};
  const shadow = (x, y, rx, ry, a) => pool(x, y, rx, ry, [16, 6, 30], a);
  const quad = (a, fill) => {g.beginPath(); a.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill()};
  const layer = (depth, draw) => {g.save(); g.translate(cam * depth, 0); draw(); g.restore()};
  const ease = (o, to, k = .09) => o.k += (to - o.k) * k;
  // 動かない家具は一度だけ描いて使い回す
  function still(name, draw) {
    let c = baked[name];
    if (!c) {
      const keep = g; c = baked[name] = make(); c.canvas.width = Math.ceil(SPAN * Z); c.canvas.height = Math.ceil(900 * Z);
      c.setTransform(Z, 0, 0, Z, -X0 * Z, 0); g = c; draw(); g = keep;
    }
    g.drawImage(c.canvas, X0, 0, SPAN, 900);
  }

  // ---- 奥: 壁、床、窓 ----
  function wall() {
    box(X0, 0, SPAN, 700, down(0, 700, '#a294b4', '#b3a3ba'));
    for (let i = 0; i < 46; i++) box(X0 + i * 48, 0, 2, 560, C('#c3b4c8', .28));
    box(X0, 566, SPAN, 134, down(566, 700, '#c0b1c2', '#a897b0')); box(X0, 560, SPAN, 8, C('#d3c6d0')); box(X0, 568, SPAN, 5, C('#3a2848', .35));
    for (let i = 0; i < 18; i++) {g.strokeStyle = C('#6d5a78', .35); g.lineWidth = 2; g.strokeRect(X0 + 14 + i * 122, 586, 100, 74)}
    box(X0, 676, SPAN, 24, C('#cbbdca')); box(X0, 674, SPAN, 3, C('#3a2848', .4));
    // 床板は消失点へ向かう
    box(X0, 700, SPAN, 200, down(700, 900, '#7a4f48', '#a06c54'));
    g.save(); g.beginPath(); g.rect(X0, 700, SPAN, 200); g.clip(); g.strokeStyle = C('#3c2430', .6); g.lineWidth = 2;
    for (let i = -22; i <= 22; i++) {g.beginPath(); g.moveTo(VX + i * 58, 700); g.lineTo(VX + i * 58 * 1.62, 905); g.stroke()}
    for (let i = -22; i < 22; i++) {
      const at = (n, z) => [VX + n * 58 * z, VY + 330 * z], z = 1 + .58 * rnd(i + 40), tone = rnd(i + 140);
      quad([at(i, 1), at(i + 1, 1), at(i + 1, z), at(i, z)], C(tone > .5 ? '#c08a68' : '#4a2c34', .12)); quad([at(i, z), at(i + 1, z), at(i + 1, 1.62), at(i, 1.62)], C(tone > .3 && tone < .7 ? '#c08a68' : '#4a2c34', .1));
      g.beginPath(); g.moveTo(...at(i, z)); g.lineTo(...at(i + 1, z)); g.stroke();
    }
    g.restore(); shadow(800, 700, 1200, 26, .55);
    // 敷物
    oval(720, 830, 430, 62, C('#54395c')); oval(720, 826, 430, 62, C('#8b6a94'));
    for (const [k, w] of [[.94, 4], [.89, 1.6], [.5, 1.6]]) {g.strokeStyle = C('#cdb4cf', .7); g.lineWidth = w; g.beginPath(); g.ellipse(720, 826, 430 * k, 62 * k, 0, 0, TAU); g.stroke()}
    for (let i = 0; i < 18; i++) {const a = i * TAU / 18; oval(720 + Math.cos(a) * 300, 826 + Math.sin(a) * 43, 9, 3, C('#cdb4cf', .55))}
    // 窓の穴をあけて、枠を入れる
    const {x, y, w, h} = WIN;
    shadow(x + w / 2, y + h + 26, 520, 40, .4);
    slab(x - 20, y - 18, w + 40, h + 30, C('#d9ceda')); g.clearRect(x, y, w, h);
    box(x, y, w, 7, 'rgba(20,8,36,.35)'); box(x, y, 6, h, 'rgba(20,8,36,.3)');
    for (const a of [678, 1048]) {box(a, y, 14, h, across(a, a + 14, '#efe6ee', '#b3a4b8')); g.strokeStyle = C(LINE, .6); g.lineWidth = 1.5; g.strokeRect(a, y, 14, h)}
    for (const [a, b] of [PANES[0], PANES[2]]) {box(a, 178, b, 9, C('#d9ceda')); g.strokeStyle = C(LINE, .55); g.lineWidth = 1.4; g.strokeRect(a, 178, b, 9)}
    g.strokeStyle = C(LINE, .7); g.lineWidth = 2; g.strokeRect(x, y, w, h);
    quad([[x - 34, 440], [x + w + 34, 440], [x + w + 44, 452], [x - 44, 452]], C('#eadfe8')); slab(x - 44, 452, w + 88, 11, C('#c4b5c8')); box(x - 40, 463, w + 80, 12, 'rgba(24,10,40,.32)');
    // 窓辺の小さな鉢と本
    slab(966, 430, 70, 10, C('#5f7ea8'), 1.4); slab(972, 421, 58, 9, C('#c08a5a'), 1.4);
    g.save(); g.translate(-124, 0); art('M898 414 L930 414 L926 443 L902 443 Z', across(898, 930, '#d9a58a', '#a8705e')); for (const [a, b, r] of [[914, 402, 15], [903, 408, 9], [926, 407, 9]]) {oval(a, b, r + 1.5, r + 1.5, C(LINE)); oval(a, b, r, r, C('#7ba384')); for (let i = 0; i < 6; i++) oval(a + Math.cos(i * 1.9) * r * .6, b + Math.sin(i * 1.9) * r * .6, 1.2, 1.2, C('#d8e6cf'))} g.restore();
  }
  function bench() {
    // 窓下のベンチ: 引き出し、座面、クッション、ひざ掛け
    shadow(765, 748, 300, 20, .6);
    slab(536, 601, 464, 139, down(601, 740, '#a97a62', '#855a4d')); box(536, 601, 464, 14, 'rgba(24,10,40,.38)');
    for (let i = 0; i < 3; i++) {const x = 548 + i * 150; slab(x, 620, 140, 104, down(620, 724, '#b98a6e', '#966855'), 1.6); box(x + 3, 622, 134, 3, C('#e0b896', .5)); oval(x + 70, 646, 9, 4, C('#4a2f38')); oval(x + 70, 644.6, 8, 3, C('#d6b276'))}
    art('M556 546 L984 546 L1004 568 L532 568 Z', C('#8f9cbc')); art('M536 566 L1000 566 C1008 572 1008 596 1000 602 L536 602 C528 596 528 572 536 566 Z', down(566, 602, '#7d8bb0', '#5b6790'));
    pen('M690 567 L690 601 M846 567 L846 601', LINE, 1.6, .5); pen('M540 572 L996 572', '#b9c4de', 1.6, .6);
    // クッション
    g.save(); g.translate(612, 556); g.rotate(-.1); art('M-52 0 C-60 -34 -58 -70 -50 -92 C-20 -84 20 -84 50 -94 C58 -66 58 -30 52 0 C20 -8 -20 -8 -52 0 Z', ramp(-50, -90, 50, 0, '#d8b479', '#a97c4c'), {on: [['M-60 8 L60 8 L60 -26 C20 -14 -20 -12 -60 -22 Z', '#5f3d3c', .35]]}); pen('M-34 -78 L-30 -14 M-12 -84 L-10 -10 M12 -84 L11 -10 M34 -80 L31 -14', '#f0d9a6', 1.6, .5); g.restore();
    g.save(); g.translate(704, 560); g.rotate(.12); art('M-44 0 C-52 -28 -50 -58 -43 -78 C-16 -70 16 -70 42 -80 C50 -56 50 -26 44 0 C16 -7 -16 -7 -44 0 Z', ramp(-44, -80, 44, 0, '#c98a9e', '#8f5a78'), {on: [['M-50 8 L52 8 L52 -22 C16 -12 -16 -10 -50 -18 Z', '#4a2848', .35]]}); g.restore();
    // 無造作に置いたひざ掛け
    art('M842 552 C868 540 930 542 962 552 C972 566 970 590 976 622 C978 648 966 660 952 656 C940 664 926 654 912 660 C896 652 882 664 868 656 C856 652 854 634 856 612 C858 588 846 572 842 552 Z', ramp(842, 550, 976, 650, '#e4d8d2', '#b7a2ae'), {on: [['M890 545 C900 580 892 620 898 670 L880 670 C876 620 884 580 872 545 Z', '#7b6684', .4], ['M944 545 C948 590 944 620 952 670 L934 670 C930 630 934 590 928 545 Z', '#7b6684', .4]]});
    for (let i = 0; i < 9; i++) pen(`M${862 + i * 12} 656 l${(i % 3) - 1} 12`, '#e4d8d2', 2.4);
    pen('M852 580 C890 572 930 574 970 582 M856 600 C890 592 934 594 973 602', '#b0627a', 3, .7);
  }
  function plant() {
    shadow(386, 748, 74, 14, .6);
    const leaf = (x, y, n, q, c) => {g.strokeStyle = C('#3f5f4e'); g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(386, 660); g.quadraticCurveTo(386 + (x - 386) * .25, y + 60, x, y); g.stroke();
      g.save(); g.translate(x, y); g.rotate(q); g.scale(n, n); art('M0 6 C-30 2 -40 -34 -26 -64 C-18 -82 -6 -92 0 -98 C6 -92 18 -82 26 -64 C40 -34 30 2 0 6 Z', across(-34, 34, c, '#4b7a63'), {on: [['M0 10 L0 -100 L50 -100 L50 10 Z', '#1f3a3c', .25]]}); pen('M0 4 L0 -92 M0 -14 L-24 -34 M0 -34 L-24 -56 M0 -56 L-16 -74 M0 -14 L24 -34 M0 -34 L24 -56 M0 -56 L16 -74', '#b9d6b4', 1.4, .55); g.restore()};
    leaf(372, 482, .95, -.1, '#5d8f74'); leaf(424, 512, .9, .6, '#578a70'); leaf(338, 526, .85, -.85, '#6a9c7e'); leaf(400, 566, .8, .32, '#74a886'); leaf(352, 588, .7, -.55, '#6a9c7e'); leaf(434, 594, .66, 1.15, '#74a886'); leaf(330, 618, .55, -1.3, '#7fb290');
    art('M346 656 L426 656 L416 748 C400 754 372 754 356 748 Z', across(346, 426, '#d9cfd4', '#8f7f95')); slab(341, 648, 90, 14, across(341, 431, '#e8dfe2', '#a394a8'));
  }
  function clock() {
    oval(394, 162, 46, 46, 'rgba(20,8,36,.32)'); oval(388, 156, 44, 44, C('#5a4460')); oval(388, 156, 37, 37, C('#ece3e2'));
    for (let i = 0; i < 12; i++) {const a = i * TAU / 12; g.strokeStyle = C(LINE, .7); g.lineWidth = i % 3 ? 1.4 : 3; g.beginPath(); g.moveTo(388 + Math.sin(a) * 31, 156 - Math.cos(a) * 31); g.lineTo(388 + Math.sin(a) * 34.5, 156 - Math.cos(a) * 34.5); g.stroke()}
  }
  function hands() {
    for (const [turn, len, w] of [[state.t / 12, 18, 4.4], [state.t % 1, 27, 2.8]]) {g.strokeStyle = C(LINE); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(388, 156); g.lineTo(388 + Math.sin(turn * TAU) * len, 156 - Math.cos(turn * TAU) * len); g.stroke()} oval(388, 156, 3.6, 3.6, C('#b0627a'));
  }
  function curtains(s) {
    const top = 34, low = 540, k = state.curtain.k;
    slab(418, 26, 904, 8, C('#6b4a50'), 1.4); for (const x of [416, 1324]) oval(x, 30, 9, 9, C('#a07a62'));
    for (const side of [1, -1]) {
      const from = side > 0 ? 430 : 1310, w = 84 + 358 * k, n = 7, sway = Math.sin(s * .6) * 3 * (1 - k * .6), at = (i, b) => from + side * (w * i / n + (b ? sway * i / n + 4 : 0));
      const hem = () => {for (let i = n; i > 0; i--) g.quadraticCurveTo((at(i, 1) + at(i - 1, 1)) / 2, low + 11, at(i - 1, 1), low)};
      const fall = () => {g.moveTo(at(n), top); g.bezierCurveTo(at(n) + side * 2, 200, at(n, 1) - side * 5, 380, at(n, 1), low)};
      g.beginPath(); fall(); hem(); g.lineTo(at(0), top); g.closePath(); g.fillStyle = side > 0 ? across(from, from + w, '#6d6296', '#978cbd') : across(from - w, from, '#978cbd', '#6d6296'); g.fill();
      g.save(); g.clip();
      for (let i = 0; i < n; i++) quad([[at(i), top], [at(i + 1), top], [at(i + 1, 1), low + 14], [at(i, 1), low + 14]], across(at(i), at(i + 1), 'rgba(24,10,52,.45)', 'rgba(24,10,52,0)', 'rgba(255,240,255,.16)', 'rgba(24,10,52,.12)'));
      g.restore(); g.strokeStyle = C(LINE, .8); g.lineWidth = 1.8; g.beginPath(); fall(); hem(); g.stroke();
    }
  }
  const sag = x => 14 + 30 * Math.sin(Math.PI * ((((x + 260) % 300) + 300) % 300) / 300);
  const BULBS = Array.from({length: 38}, (_, i) => -240 + i * 56);
  function wire() {g.beginPath(); for (let x = X0; x <= X0 + SPAN; x += 10) g.lineTo(x, sag(x)); g.strokeStyle = C('#2a1d3a'); g.lineWidth = 2; g.stroke(); for (const x of BULBS) oval(x, sag(x) + 9, 4.6, 6.6, C('#cbb8ae'))}
  function cat(s, real) {
    const awake = real - state.cat < 3, breath = 1 + Math.sin(s * 1.4) * .025, wag = Math.sin(s * (awake ? 5 : .8)) * (awake ? 12 : 4);
    g.save(); g.translate(596, 445); g.scale(.92, .92); shadow(4, 0, 92, 8, .5);
    g.lineCap = 'round'; for (const [c, w] of [[LINE, 16], ['#5b5068', 12.4]]) {g.strokeStyle = C(c); g.lineWidth = w; g.beginPath(); g.moveTo(66, -14); g.bezierCurveTo(98, -8, 96, 20, 90 + wag, 56); g.stroke()}
    g.save(); g.scale(1, breath); art('M-58 0 C-66 -24 -50 -46 -20 -52 C20 -60 66 -50 78 -22 C84 -8 78 0 68 0 Z', down(-56, 0, '#8a7d9a', '#51465e')); pen('M-18 -49 C20 -57 62 -47 74 -21', '#d6cfe6', 2.4, .75); pen('M30 0 C28 -16 40 -28 56 -26', LINE, 2, .6); art('M-46 0 C-48 -9 -40 -13 -26 -12 C-14 -12 -10 -6 -12 0 Z', C('#8a7d9a'), {line: 1.8}); g.restore();
    g.translate(-50, awake ? -48 : -33);
    art('M-29 -10 L-29 -37 L-12 -25 C-5 -28 5 -28 12 -25 L29 -37 L29 -10 C31 8 17 20 0 20 C-17 20 -31 8 -29 -10 Z', down(-34, 20, '#8a7d9a', '#5f536e')); pen('M-10 -24 C-4 -26 4 -26 11 -24 L27 -34', '#d6cfe6', 2, .7);
    g.fillStyle = C('#c492a4', .85); g.fill(P('M-25 -17 L-25 -30 L-16 -23 Z M25 -17 L25 -30 L16 -23 Z')); oval(0, 9, 11, 7, C('#e0d6da'));
    if (awake) for (const m of [-1, 1]) {oval(m * 12, -4, 5, 5.5, C('#f0d870')); oval(m * 12, -4, 1.8, 5, C(LINE))} else pen('M-18 -3 C-15 1 -9 1 -6 -3 M6 -3 C9 1 15 1 18 -3', LINE, 2.2);
    g.fillStyle = C('#b0627a'); g.fill(P('M-3.4 4 L3.4 4 L0 7.6 Z')); pen('M0 7.6 C-1 11 -5 11.5 -7 10 M0 7.6 C1 11 5 11.5 7 10', LINE, 1.4); g.restore();
  }

  // ---- 本棚: 2連。手前の面は y 112〜735 ----
  const TOP = 128, STEP = 120, BAYS = [-255, 25], books = [];
  const base = row => TOP + (row + 1) * STEP - 12;
  BAYS.forEach((bay, b) => {
    for (let row = 0; row < 5; row++) for (let i = 0, x = bay + 17; x < bay + 258; i++) {
      const n = b * 300 + row * 40 + i, w = 11 + rnd(n) * 12, r = x - bay;
      if (b && ((row === 1 && r > 170) || (row === 2 && r > 92 && r < 168) || (row === 4 && r < 132)) || !b && row === 3 && r > 150) {x += 12; continue}
      if (r + w > 262) break;
      books.push({x, w, row, h: 66 + rnd(n + 7) * 30, color: SPINES[Math.floor(rnd(n + 3) * 8)]}); x += w + 1;
    }
  });
  const spine = b => {
    box(-b.w / 2, -b.h, b.w, b.h, C(b.color)); box(b.w * .14, -b.h, b.w * .36, b.h, C('#1c0f2c', .28)); box(-b.w / 2, -b.h, 2, b.h, C('#fff2e6', .3));
    box(-b.w * .34, -b.h * .84, b.w * .62, 3, C('#f2e6d4', .8)); box(-b.w * .34, -b.h * .75, b.w * .62, 1.6, C('#f2e6d4', .6)); box(-b.w * .34, -b.h * .16, b.w * .62, 2.2, C('#f2e6d4', .45)); g.strokeStyle = C(LINE, .7); g.lineWidth = 1.3; g.strokeRect(-b.w / 2, -b.h, b.w, b.h);
  };
  function shelf() {
    shadow(60, 732, 420, 24, .7); shadow(330, 440, 60, 340, .3);
    art('M305 112 L324 128 L324 716 L305 735 Z', C('#5a3b42'));
    for (const x of BAYS) {
      slab(x, 112, 280, 623, down(112, 735, '#a5745c', '#8a5c4c')); box(x, 112, 280, 3, C('#e2b894', .7));
      for (let row = 0; row < 5; row++) {const y0 = TOP + row * STEP, y1 = base(row), lip = Math.max(0, (y1 - VY) * .03); box(x + 15, y0, 250, y1 - y0, down(y0, y1, '#3a2636', '#5a3c44')); box(x + 15, y1 - lip, 250, lip, C('#8a5c4c'))}
    }
    for (const b of books) {g.save(); g.translate(b.x + b.w / 2, base(b.row)); spine(b); g.restore()}
    g.save(); g.translate(244, base(1)); g.scale(.86, .86); for (const m of [-1, 1]) {oval(m * 17, -72, 9, 9, C('#8d6552')); oval(m * 21, -6, 12, 9, C('#a87a5c'))} oval(0, -24, 25, 25, C('#a87a5c')); oval(0, -55, 23, 20, C('#b48565')); oval(0, -49, 10, 7, C('#e0c3a6')); for (const m of [-1, 1]) oval(m * 9, -58, 2.4, 2.8, C(LINE)); oval(0, -52, 3, 2.2, C(LINE)); g.restore();
    g.save(); g.translate(155, base(2)); g.scale(.9, .9); art('M-16 0 L16 0 L10 -7 L-10 -7 Z', C('#c0914d'), {line: 1.4}); pen('M22 -58 C30 -32 14 -12 0 -10', '#d6a75c', 3.4); oval(-2, -38, 25, 25, C('#5d80b0')); g.save(); g.beginPath(); g.arc(-2, -38, 25, 0, TAU); g.clip(); g.fillStyle = C('#8fb896'); g.fill(P('M-22 -52 C-12 -62 0 -58 -2 -48 C-6 -40 -14 -34 -18 -40 Z M4 -36 C14 -42 22 -34 16 -24 C10 -16 4 -22 4 -36 Z')); oval(8, -26, 26, 26, 'rgba(20,10,50,.25)'); g.restore(); g.restore();
    slab(44, base(4) - 62, 104, 62, down(base(4) - 62, base(4), '#a87a90', '#86607a')); slab(82, base(4) - 42, 28, 8, C('#e0d0d4'), 1.2);
    for (let i = 0; i < 4; i++) slab(-98 + i * 2, base(3) - 14 - i * 13, 90 - i * 6, 13, C(SPINES[(i * 3 + 1) % 8]), 1.3);
    // 上の棚板が落とす影
    for (const x of BAYS) for (let row = 0; row < 5; row++) {const y0 = TOP + row * STEP; box(x + 15, y0, 250, 58, down(y0, y0 + 58, 'rgba(14,6,26,.62)', 'rgba(14,6,26,0)')); box(x + 15, y0, 22, 108, across(x + 15, x + 37, 'rgba(14,6,26,.4)', 'rgba(14,6,26,0)'))}
    // 棚の上: 箱と、たれるつる草
    slab(56, 72, 96, 40, C('#8c86ad')); slab(52, 66, 104, 11, C('#a39dc4'), 1.6);
    art('M214 74 L270 74 L264 112 L220 112 Z', across(214, 270, '#e2a88c', '#a56c5c'));
    [[[220, 76], [186, 60, 176, 110, 182, 168], 6], [[238, 74], [214, 44, 206, 84, 212, 128], 4], [[252, 74], [300, 44, 322, 96, 316, 190], 8], [[264, 76], [298, 66, 302, 100, 298, 142], 5]].forEach(([a, b, n], v) => {
      g.strokeStyle = C('#4d7a5e'); g.lineWidth = 2; g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b); g.stroke();
      for (let i = 1; i <= n; i++) {const k = i / n, q = 1 - k, x = q * q * q * a[0] + 3 * q * q * k * b[0] + 3 * q * k * k * b[2] + k * k * k * b[4], y = q * q * q * a[1] + 3 * q * q * k * b[1] + 3 * q * k * k * b[3] + k * k * k * b[5]; g.save(); g.translate(x, y); g.rotate((i % 2 ? 1 : -1) * .8 + v * .2); art('M0 0 C-10 2 -11 12 0 20 C11 12 10 2 0 0 Z', C(i % 2 ? '#6fa07f' : '#84b590'), {line: 1.3}); g.restore()}
    });
  }
  function hop(real) {   // さわった本だけ、棚の絵に重ねてぴょこんと動かす
    if (!state.book) return; const k = clamp((real - state.book.t) / 1.6), b = books[state.book.i]; if (k >= 1) return;
    const y0 = TOP + b.row * STEP, up = Math.sin(Math.PI * k); g.save(); g.beginPath(); g.rect(b.x - 40, y0, b.w + 80, 108); g.clip(); box(b.x, y0, b.w, base(b.row) - y0, C('#2c1c2c')); g.translate(b.x + b.w / 2, base(b.row) - up * 9); g.rotate(up * .16); spine(b); g.restore();
  }

  // ---- 机と配信機材 ----
  function desk() {
    for (const x of [1082, 1830]) box(x, 520, 13, 192, C('#4a3138'));
    shadow(1450, 768, 460, 26, .65);
    art('M1410 604 L1440 596 L1440 766 L1410 752 Z', C('#3a3148')); slab(1440, 596, 98, 170, down(596, 766, '#5d5472', '#453c58')); slab(1450, 607, 78, 148, C('#221a32'), 1.5);
    art('M1612 521 L1640 521 L1640 766 L1612 752 Z', C('#6d4844')); slab(1640, 521, 158, 245, down(521, 766, '#a5745c', '#80564a')); for (let i = 0; i < 3; i++) {slab(1650, 540 + i * 74, 138, 64, C('#b08066'), 1.5); oval(1719, 566 + i * 74, 10, 4, C('#e0bc80'))}
    art('M1062 488 L1860 488 L1860 507 L1040 507 Z', across(1040, 1860, '#b98a6c', '#a5745c')); slab(1040, 507, 830, 15, down(507, 522, '#96695a', '#744c48')); box(1040, 522, 830, 22, 'rgba(24,10,40,.35)');
    pen('M1120 495 L1230 493 M1290 502 L1480 499 M1560 494 L1740 497', '#e2b890', 1.3, .4); slab(1050, 522, 17, 246, across(1050, 1067, '#a5745c', '#6d4844'));
    // モニター、スピーカー
    oval(1398, 495, 62, 6, C(LINE)); oval(1398, 494, 59, 5, C('#4a4260')); slab(1388, 466, 20, 28, C('#3a3150')); shadow(1398, 500, 110, 7, .4);
    art('M1266 316 H1530 Q1537 316 1537 323 V465 Q1537 472 1530 472 H1266 Q1259 472 1259 465 V323 Q1259 316 1266 316 Z', C('#362d4a')); box(1267, 324, 262, 140, C('#120e1e')); slab(1385, 307, 26, 10, C('#3f3655'), 1.3);
    for (const x of [1192, 1552]) {slab(x, 408, 48, 88, across(x, x + 48, '#5a5072', '#3a3150')); for (const [y, r] of [[430, 9], [465, 17]]) {oval(x + 24, y, r + 2, r + 2, C(LINE)); oval(x + 24, y, r, r, C('#6d6388')); oval(x + 24, y, r * .4, r * .4, C('#2a2238'))}}
    // キーボードとマウス
    art('M1322 498 L1452 498 L1460 506 L1314 506 Z', C('#cfc4d2'), {line: 1.5}); art('M1484 502 C1486 496 1506 496 1508 503 C1504 506 1488 506 1484 502 Z', C('#e4dae0'), {line: 1.4});
    // マイク
    oval(1158, 497, 22, 4.6, C(LINE)); oval(1158, 496, 20, 3.8, C('#4a4260')); box(1156, 448, 4, 48, C('#3a3150')); art('M1144 442 C1144 456 1172 456 1172 442', 'rgba(0,0,0,0)', {line: 3}); art('M1147 396 C1147 384 1169 384 1169 396 L1169 434 C1169 446 1147 446 1147 434 Z', across(1147, 1169, '#8f86ab', '#4a4260')); pen('M1149 402 L1167 402 M1149 409 L1167 409 M1149 395 L1167 395', LINE, 1.1, .6); pen('M1148 420 L1168 420', '#d6a75c', 2.4);
    // リングライト（広い画面で見える）
    oval(1684, 494, 30, 5, C('#3a3150')); box(1681, 400, 6, 92, C('#4a4260')); g.lineWidth = 17; g.strokeStyle = C(LINE); g.beginPath(); g.arc(1684, 352, 46, 0, TAU); g.stroke(); g.lineWidth = 13; g.strokeStyle = C('#d5cad2'); g.stroke();
    // デスクランプ
    oval(1112, 497, 27, 5.4, C(LINE)); oval(1112, 495.6, 25, 4.6, C('#b58a4a')); pen('M1112 494 L1128 436 L1092 388', LINE, 7.4); pen('M1112 494 L1128 436 L1092 388', '#d6a75c', 4.2); oval(1128, 436, 5.6, 5.6, C('#8a6238'));
    art('M1082 376 C1092 370 1104 376 1106 386 C1116 394 1120 404 1120 416 L1056 416 C1056 398 1068 384 1082 376 Z', across(1056, 1120, '#e6bd74', '#a8783e')); pen('M1066 410 C1068 398 1076 388 1086 382', '#fff0cc', 2.6, .7);
    // ネオンの管（消えているとき）
    pen(NEON, '#cdbccb', 6);
  }
  const NEON = 'M1462 126 C1430 130 1410 156 1416 188 C1422 220 1452 236 1482 226 C1456 218 1442 198 1442 174 C1442 154 1450 138 1462 126 Z M1494 150 L1498 162 L1510 166 L1498 170 L1494 182 L1490 170 L1478 166 L1490 162 Z';

  // ---- 椅子: 机から引いて、横向きに置いたまま ----
  function chair() {
    shadow(1026, 834, 150, 20, .65);
    for (const d of ['M1022 790 L1096 806 L1094 814 L1022 806 Z', 'M1030 790 L956 806 L958 814 L1030 806 Z', 'M1018 792 L926 820 L930 830 L1032 810 Z', 'M1034 792 L1126 820 L1122 830 L1020 810 Z', 'M1018 794 L1022 836 L1034 836 L1036 794 Z']) art(d, C('#4a4260'), {line: 1.8});
    for (const [x, y, r] of [[1096, 817, 8], [956, 817, 8], [928, 833, 10], [1124, 833, 10], [1028, 842, 11]]) {oval(x, y, r, r, C(LINE)); oval(x + 1, y - 1, r * .6, r * .6, C('#6d6388'))}
    slab(1018, 654, 20, 70, across(1018, 1038, '#5d5478', '#332a48')); slab(1022, 724, 12, 70, across(1022, 1034, '#9a90b0', '#4a4260'), 1.6);
    // 背もたれを支える腕、背もたれ
    pen('M1020 662 C966 668 934 640 926 566', LINE, 13); pen('M1020 662 C966 668 934 640 926 566', '#5d5478', 9);
    art('M914 440 C924 434 938 436 942 446 C944 482 950 520 960 556 C966 584 964 606 960 622 C954 630 942 630 936 622 C930 596 918 560 912 520 C908 488 908 460 914 440 Z', across(906, 964, '#5d5478', '#8076a0'));
    art('M944 634 C940 622 956 616 976 618 L1110 622 C1136 624 1142 636 1138 648 C1134 658 1118 660 1100 660 L968 660 C952 660 944 650 944 634 Z', down(618, 660, '#8f84ad', '#4f4668')); pen('M962 624 C1010 622 1070 626 1120 629', '#cdc4e2', 2.2, .7);
    pen('M1006 620 L1006 566', LINE, 11); pen('M1006 620 L1006 566', '#4a4260', 7); art('M964 556 C964 550 970 548 978 548 L1056 550 C1070 552 1070 564 1056 566 L976 566 C968 566 964 562 964 556 Z', across(964, 1068, '#6d6388', '#8f84ad')); pen('M974 551 L1056 553', '#cdc4e2', 1.8, .7);
    // 背にかけたひざ掛け
    art('M902 452 C908 426 944 424 952 448 C958 482 966 520 974 556 C968 562 962 556 956 562 C950 568 942 562 936 568 C930 574 922 568 916 574 C908 580 900 574 892 578 C890 536 894 490 902 452 Z', across(892, 972, '#a5713f', '#e2b77e'), {on: [['M890 440 L918 440 C912 490 910 540 912 590 L880 590 Z', '#5a3a3c', .38], ['M938 432 C942 480 948 520 956 572 L944 572 C936 524 932 480 930 432 Z', '#5a3a3c', .22]]});
    pen('M897 484 C916 478 940 476 959 478 M895 502 C916 496 944 494 963 496 M893 546 C914 540 948 534 971 536', '#f6dfb4', 2.6, .6); for (let i = 0; i < 8; i++) pen(`M${896 + i * 10.4} ${577 - i * 2.4} l${(i % 3) - 1} 10`, '#e2b77e', 2);
  }

  // ---- 手前のテーブル ----
  function table() {
    shadow(560, 892, 260, 30, .6); for (const d of ['M398 730 L418 730 L396 905 L380 905 Z', 'M702 730 L722 730 L740 905 L724 905 Z', 'M552 740 L568 740 L566 905 L554 905 Z']) art(d, C('#5a3b42'));
    oval(560, 730, 237, 37, C(LINE)); oval(560, 728, 235, 36, across(325, 795, '#5f3f44', '#8a5c4c')); oval(560, 716, 235, 36, across(325, 795, '#a5745c', '#c79270')); g.strokeStyle = C(LINE, .7); g.lineWidth = 1.8; g.stroke();
    g.save(); g.clip(); pen('M320 704 C440 696 660 696 800 706 M330 718 C460 712 640 714 800 722 M360 734 C480 728 640 732 760 736', '#744c48', 1.4, .4); g.restore(); g.strokeStyle = C('#f0c8a0', .5); g.lineWidth = 1.6; g.beginPath(); g.ellipse(560, 717, 231, 34, 0, .3, 2.8); g.stroke();
    // 開いた本と眼鏡
    g.save(); g.translate(384, -238); g.scale(.95, .95); shadow(66, 1006, 96, 12, .45);
    art('M66 1000 C46 988 10 986 -20 992 L-32 1008 C0 1002 42 1004 64 1016 Z', C('#e6dcd2'), {on: [['M66 1000 C56 994 46 991 34 989 L30 1003 C44 1005 56 1010 64 1016 Z', '#8f7f92', .5]]}); art('M66 1000 C86 988 122 986 152 991 L164 1006 C132 1001 90 1004 64 1016 Z', C('#f4eae0')); pen('M-14 996 C10 992 34 994 50 1000 M-18 1001 C6 997 34 999 52 1006 M82 1000 C100 994 124 993 146 996 M82 1006 C102 999 128 998 150 1001', '#8f7f92', 1.4, .7); g.restore();
    // コーヒー
    g.save(); g.translate(394, -108); g.scale(.84, .84); shadow(262, 994, 74, 13, .5); oval(256, 988, 58, 10.5, C(LINE)); oval(256, 987, 56, 9.5, C('#d8cad0')); oval(256, 985, 40, 6, C('#a89aa4')); pen('M286 934 C316 928 318 966 284 968', LINE, 13); pen('M286 934 C316 928 318 966 284 968', '#e0d4d6', 8.5);
    art('M220 918 L292 918 C293 948 288 972 274 984 C266 988 246 988 238 984 C224 972 219 948 220 918 Z', across(220, 292, '#b8a8b8', '#f4ecea'), {on: [['M216 914 L238 914 C236 944 242 970 250 990 L226 990 Z', '#6f5e78', .3]]}); oval(256, 918, 36, 7.5, C(LINE)); oval(256, 918, 34, 6.4, C('#e8dede')); oval(256, 919.4, 30, 5, C('#4b2a28')); oval(262, 919, 14, 2, C('#a87050', .7)); g.fillStyle = C('#b0627a'); g.fill(P('M258 964 C244 954 242 942 250 940 C254 939 257 942 258 945 C259 942 263 939 267 940 C274 942 272 954 258 964 Z')); g.restore();
    // キャンドル
    shadow(716, 722, 34, 6, .5); art('M694 676 L738 676 L735 716 C728 722 704 722 697 716 Z', across(694, 738, '#c98a6e', '#f0c49c')); oval(716, 676, 22, 4.6, C(LINE)); oval(716, 676, 20.5, 3.6, C('#f6e2c4')); box(715, 666, 2, 10, C(LINE));
  }

  // ---- 光の地図 ----
  function lightMap(s, low, night, dusk, on) {
    const {lamp, fairy, candle, pc} = on, open = 1 - .82 * state.curtain.k, day = 1 - night, keep = g;
    g = map; g.setTransform(.12, 0, 0, .12, -X0 * .12, 0); g.globalCompositeOperation = 'source-over';
    let a = mix([.86, .83, .86], [.8, .56, .56], dusk); a = mix(a, [.2, .2, .36], night); a = a.map(v => v * (1 - .35 * state.curtain.k * day));
    box(X0, 0, SPAN, 900, css(a.map(v => v * 255)));
    const q = g.createRadialGradient(850, 380, 200, 800, 420, 1100); q.addColorStop(0, 'rgba(8,4,24,0)'); q.addColorStop(1, css([8, 4, 24], .26 + .16 * night)); box(X0, 0, SPAN, 900, q);
    g.globalCompositeOperation = 'lighter';
    // 窓から: まわりのにじみと、床に落ちる窓の形
    const sky = mix(mix(low, [255, 246, 230], .5), [118, 146, 232], night), w = (.42 * day + .12 * dusk + .34 * night) * open;
    pool(870, 300, 640, 420, sky, w); pool(790, 575, 330, 90, sky, w * .8);
    for (const e of [0, 10, 20, 30]) for (const [x, n] of PANES) {const l = x + e, m = x + n - e; quad([[l + 6, 744 + e * .3], [m + 6, 744 + e * .3], [VX + (m - VX) * 1.42 - 230, 915], [VX + (l - VX) * 1.42 - 230, 915]], css(sky, (.13 * day + .12 * night) * open))}
    // 灯り
    pool(1096, 440, 560, 390, [255, 168, 88], .8 * lamp); pool(1092, 496, 210, 76, [255, 214, 150], .95 * lamp); pool(1010, 650, 300, 190, [255, 150, 80], .34 * lamp);
    const beat = 1 - .05 * Math.abs(Math.sin(s * .9)); pool(1398, 480, 430, 330, [96, 116, 255], .62 * pc * beat * (.3 + .7 * night)); pool(1390, 512, 190, 40, [150, 170, 255], .5 * pc * (.3 + .7 * night)); pool(1450, 176, 300, 210, [255, 96, 170], .5 * pc * (.25 + .75 * night)); pool(1490, 760, 220, 90, [214, 90, 255], .55 * pc * (.3 + .7 * night));
    const f = .86 + .09 * Math.sin(s * 7.3) * Math.sin(s * 3.1) + .05 * Math.sin(s * 13); pool(716, 690, 360, 200, [255, 150, 70], .72 * candle * f); pool(680, 716, 200, 60, [255, 190, 110], .7 * candle * f);
    for (let x = -200; x < 1900; x += 190) pool(x, 40, 260, 190, [255, 176, 96], .3 * fairy);
    g.globalCompositeOperation = 'source-over'; g = keep;
  }

  // ---- 光るもの ----
  function screenGlow(s, sky, pc, night) {
    if (pc < .02) return; const [top, low, far] = sky;
    g.save(); g.globalAlpha = pc * (.9 + .1 * (1 - night)); g.beginPath(); g.rect(1267, 324, 262, 140); g.clip(); box(1267, 324, 262, 140, '#1a1636');
    box(1275, 332, 166, 98, down(332, 430, css(mix(top, [90, 80, 190], .4)), css(mix(low, [250, 160, 190], .35)))); g.save(); g.beginPath(); g.rect(1275, 332, 166, 98); g.clip(); oval(1402, 354, 8, 8, '#fff4d8');
    g.fillStyle = css(mix(far, [90, 74, 160], .5)); g.fill(P('M1270 432 V398 C1294 392 1306 370 1322 362 C1338 370 1346 394 1362 396 C1380 386 1392 376 1402 372 C1418 382 1430 400 1450 406 V432 Z')); g.fillStyle = css(mix(far, [26, 18, 62], .65)); g.fill(P('M1270 432 V416 C1306 404 1340 414 1370 416 C1400 418 1424 410 1450 418 V432 Z')); g.restore();
    box(1280, 337, 37, 12, '#ee4a68'); oval(1286.5, 343, 2.4, 2.4, '#fff'); box(1292, 341, 19, 4, '#fff'); box(1449, 332, 73, 98, 'rgba(255,255,255,.07)');
    g.save(); g.beginPath(); g.rect(1449, 334, 73, 94); g.clip(); for (let i = 0; i < 8; i++) {const n = Math.floor(s * .18) + i, y = 334 + (i - (s * .18) % 1) * 14; oval(1457, y + 5, 3.6, 3.6, css(SPINES[n % 8].map(v => Math.min(255, v * 1.25)))); box(1465, y + 1, 14 + rnd(n) * 12, 2.4, 'rgba(255,255,255,.45)'); box(1465, y + 6, 22 + rnd(n + 50) * 30, 3, 'rgba(255,255,255,.8)')} g.restore();
    for (let i = 0; i < 39; i++) {const v = 3 + 20 * Math.abs(Math.sin(s * 1.7 + i * .7) * Math.sin(s * 1.1 + i * .31)); box(1275 + i * 6.4, 460 - v, 4, v, css(mix([255, 140, 190], [130, 200, 255], i / 39)))} g.restore();
    glow(g, 1398, 394, 330, [120, 130, 255], .16 * pc * (.2 + .8 * night)); oval(1398, 312, 2, 2, css([124, 240, 176], pc));
    // ネオンの月
    g.save(); g.lineJoin = 'round'; for (const [w, c, a] of [[16, [255, 80, 160], .14], [9, [255, 100, 175], .3], [4.4, [255, 170, 210], .95], [1.8, [255, 240, 248], 1]]) {g.strokeStyle = css(c, a * pc); g.lineWidth = w; g.stroke(P(NEON))} g.restore(); glow(g, 1456, 178, 190, [255, 90, 165], .2 * pc * (.3 + .7 * night));
    // 冷却ファン
    [644, 716].forEach((y, i) => {const hue = mix([255, 110, 190], [120, 160, 255], .5 + .5 * Math.sin(s * .5 + i * 1.8)); glow(g, 1489, y, 74, hue, .45 * pc); g.strokeStyle = css(hue, pc); g.lineWidth = 3.6; g.beginPath(); g.arc(1489, y, 28, 0, TAU); g.stroke(); g.lineWidth = 2.4; for (let b = 0; b < 7; b++) {const a = b * TAU / 7 + s * 2.4, r = (d, n) => [1489 + Math.cos(a + d) * n, y + Math.sin(a + d) * n]; g.beginPath(); g.moveTo(...r(0, 7)); g.quadraticCurveTo(...r(.25, 16), ...r(.75, 24)); g.stroke()}});
    for (let i = 0; i < 16; i++) box(1322 + i * 8.2, 500.5, 5.6, 2.4, css(mix([255, 130, 190], [130, 180, 255], .5 + .5 * Math.sin(s * .8 + i * .3)), .85 * pc));
  }
  const spot = make(); spot.canvas.width = spot.canvas.height = 64; {const q = spot.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,186,104,1)'); q.addColorStop(1, 'rgba(255,186,104,0)'); spot.fillStyle = q; spot.fillRect(0, 0, 64, 64)}
  const lampGlow = (k, night) => {if (k < .02) return; g.beginPath(); g.ellipse(1088, 416, 31, 5, 0, 0, TAU); g.fillStyle = css([255, 240, 205], k); g.fill(); quad([[1058, 418], [1118, 418], [1190, 506], [1000, 506]], down(418, 506, css([255, 214, 140], .3 * k), css([255, 200, 120], 0))); glow(g, 1088, 416, 210, [255, 190, 110], .42 * k * (.4 + .6 * night)); glow(g, 1088, 416, 60, [255, 236, 190], .5 * k)};
  const fairyGlow = (s, k, night) => {if (k > .02) BULBS.forEach((x, i) => {const y = sag(x) + 9, a = k * (.76 + .24 * Math.sin(s * .9 + i * 2)); g.globalAlpha = .42 * a * (.4 + .6 * night); g.drawImage(spot.canvas, x - 44, y - 44, 88, 88); g.globalAlpha = 1; oval(x, y, 4.4, 6.4, css([255, 232, 184], a))})};
  function flame(s, k) {
    if (k < .02) return; const f = Math.sin(s * 7.3) * Math.sin(s * 3.1), lean = f * 2.2, h = (19 + f * 2.4) * k; glow(g, 716, 660, 150, [255, 160, 80], .38 * k * (1 + f * .12));
    for (const [n, c] of [[1, [255, 170, 80]], [.58, [255, 244, 206]]]) {g.fillStyle = css(c, .95); g.beginPath(); g.moveTo(716, 671); g.bezierCurveTo(716 - 8 * n, 668, 716 - 5 * n + lean * .4, 671 - h * .6 * n, 716 + lean, 671 - h * n); g.bezierCurveTo(716 + 5 * n + lean * .4, 671 - h * .6 * n, 716 + 8 * n, 668, 716, 671); g.fill()}
  }
  function steam(s, real) {
    const k = real - state.cup, more = k < 6 ? Math.sin(Math.PI * clamp(k / 6)) : 0, h = 92 + 66 * more;
    for (let i = 0; i < 3; i++) {const a = (.2 + .24 * more) * (.7 + .3 * Math.sin(s * .8 + i * 2)); g.strokeStyle = down(656, 656 - h, css([255, 240, 236], 0), css([255, 240, 236], a), css([235, 232, 255], a * .4), css([235, 232, 255], 0)); g.lineWidth = 7 + i * 2; g.lineCap = 'round'; g.beginPath(); for (let j = 0; j <= 16; j++) g.lineTo(599 + i * 10 + Math.sin(j * .42 - s * .9 + i * 1.7) * (3 + j * .8), 656 - h * j / 16); g.stroke()}
  }

  function draw({t, s, real, P: sky, w, h, dpr, night, asleep, outside}) {
    U = Math.max(h / 900, w / 2000); ox = w / U / 2 - 800; oy = (h / U - 900) / 2;
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    const fresh = Z !== U * dpr || body.canvas.width !== cw || body.canvas.height !== ch;
    if (Z !== U * dpr || body.canvas.width !== cw || body.canvas.height !== ch) {Z = U * dpr; for (const k in baked) delete baked[k]; for (const c of [body, mask]) {c.canvas.width = cw; c.canvas.height = ch} map.canvas.width = Math.ceil(SPAN * .12); map.canvas.height = 108}
    state.t = t; state.real = real;
    const low = sky[1], dusk = clamp(smooth(16, 18, t) * (1 - smooth(18.6, 20, t)) + .7 * smooth(4.5, 6, t) * (1 - smooth(7, 9, t)));
    const auto = asleep ? 0 : t > 12 ? smooth(16.8, 18.6, t) : 1 - smooth(5, 6.5, t);
    if (state.auto !== auto > .5) {state.auto = auto > .5; for (const k of ['lamp', 'fairy', 'candle', 'pc']) state[k].want = null}
    for (const k of ['lamp', 'fairy', 'candle']) ease(state[k], state[k].want ?? auto); ease(state.pc, state.pc.want ?? (asleep ? 0 : 1)); ease(state.curtain, state.curtain.want);
    state.push *= .94; state.cam += (state.push - state.cam) * .12;     const on = {lamp: state.lamp.k, fairy: state.fairy.k, candle: state.candle.k, pc: state.pc.k};
    const key = [...Object.values(on), state.curtain.k, state.push * .1].reduce((a, v, i) => a + v * (i + 1), 0), busy = Math.abs(key - state.key) > .002 || real - state.spin < 2.7 || (state.book && real - state.book.t < 1.7);
    if (fresh || busy || !(Math.abs(real - state.at) < .1)) {state.key = key; state.at = real; cam = (Math.sin(s * .13) * 1.4 + state.cam) * 2.6; compose()}
    function compose() {
    const frame = c => c.setTransform(Z, 0, 0, Z, ox * Z, oy * Z);

    // 1. 家具を昼の色で
    g = body; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch); frame(g);
    layer(.4, () => {still('wall', () => {wall(); clock()}); hands()});
    layer(.7, () => {cat(s, real); curtains(s); still('bench', () => {bench(); wire()})});
    layer(1.2, () => {still('shelf', () => {shelf(); plant()}); hop(real)});
    layer(1.5, () => still('desk', desk));
    layer(2.2, () => {const k = clamp((real - state.spin) / 2.6), q = Math.sin(k * TAU * 1.5) * (1 - k); g.save(); g.translate(1028, 0); g.scale(1 - .3 * Math.abs(q), 1); g.translate(-1028, 0); still('chair', chair); g.restore()});
    layer(3.2, () => still('table', table));
    // 2. 光の地図を、家具のある所だけに掛ける
    lightMap(s, low, night, dusk, on);
    mask.setTransform(1, 0, 0, 1, 0, 0); mask.globalCompositeOperation = 'copy'; mask.drawImage(body.canvas, 0, 0); mask.globalCompositeOperation = 'source-in'; frame(mask); mask.drawImage(map.canvas, X0, 0, SPAN, 900);
    body.setTransform(1, 0, 0, 1, 0, 0); body.globalCompositeOperation = 'multiply'; body.drawImage(mask.canvas, 0, 0);
    }
    // 3. 外の景色 → 部屋 → 光るもの
    g = screen; g.save(); g.scale(U, U); g.translate(ox, oy);
    const k = 1.42; view = {x: 474 - cam * .5, y: 26, k};
    g.save(); g.beginPath(); g.rect(WIN.x - 12, WIN.y - 4, WIN.w + 24, WIN.h + 8); g.clip(); outside(view);
    quad([[760, 58], [850, 58], [700, 440], [610, 440]], 'rgba(255,255,255,.035)'); quad([[1130, 58], [1160, 58], [1080, 440], [1050, 440]], 'rgba(255,255,255,.04)'); box(490, 330, 760, 112, down(330, 442, 'rgba(210,222,255,0)', css([210, 222, 255], .1 + .06 * night)));
    g.restore(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(body.canvas, 0, 0); g.restore();
    g.save(); g.globalCompositeOperation = 'screen';
    layer(.7, () => fairyGlow(s, on.fairy, night)); g.restore();
    layer(1.5, () => {screenGlow(s, sky, on.pc, night); lampGlow(on.lamp, night)});
    layer(3.2, () => {flame(s, on.candle); steam(s, real)});
    // ただよう塵と、画面のふちの暗がり
    for (let i = 0; i < 26; i++) {const q = (rnd(i + 11) + s * .005 * (.5 + rnd(i + 31))) % 1, a = (.08 + .34 * Math.max(on.lamp, 1 - night)) * (.5 + .5 * Math.sin(s * .7 + i * 2.3)); oval(560 + 700 * rnd(i + 51) + Math.sin(s * .2 + i) * 20, 780 - 560 * q, 1.4 + rnd(i + 71) * 1.6, 1.4 + rnd(i + 71) * 1.6, css(mix([255, 246, 230], [255, 214, 160], on.lamp), a))}
    const v = g.createRadialGradient(840, 440, 480, 800, 450, 1180); v.addColorStop(0, 'rgba(6,3,20,0)'); v.addColorStop(1, css([6, 3, 20], .28 + .16 * night)); box(X0, -200, SPAN, 1300, v);
    g.restore();
  }

  const flip = k => {state[k].want = (state[k].want ?? state[k].k) > .5 ? 0 : 1; sound.knock()};
  // さわった場所の仕掛けを動かす。窓の外なら景色側の座標を返す
  function touch(px, py, real) {
    const x = px / U - ox, y = py / U - oy, hit = (a, b, c, d) => x > a && x < c && y > b && y < d, wide = 84 + 358 * state.curtain.k;
    if (hit(685, 630, 750, 728)) flip('candle');
    else if (hit(325, 640, 795, 770)) {state.cup = real; sound.chime(.1)}
    else if (hit(885, 425, 975, 625) || hit(925, 540, 1145, 850)) {state.spin = real; sound.knock()}
    else if (hit(1040, 365, 1142, 512)) flip('lamp');
    else if (hit(1146, 300, 1740, 512) || hit(1405, 590, 1545, 770) || hit(1395, 110, 1525, 245)) flip('pc');
    else if (hit(505, 372, 690, 505)) {state.cat = real; sound.chime(.07)}
    else if (y < 62) flip('fairy');
    else if (hit(X0, 100, 326, 740)) {
      const row = clamp(Math.floor((y - TOP) / STEP), 0, 4), near = books.map((b, i) => [b.row === row ? Math.abs(b.x + b.w / 2 - x) : 999, i]).sort((a, b) => a[0] - b[0])[0]; state.book = {i: near[1], t: real}; sound.knock();
    }
    else if (y < 555 && ((x > 425 && x < 440 + wide) || (x > 1300 - wide && x < 1315))) {state.curtain.want = 1 - state.curtain.want; sound.knock()}
    else if (hit(WIN.x, WIN.y, WIN.x + WIN.w, WIN.y + WIN.h)) return {x: (x - view.x) / view.k, y: (y - view.y) / view.k};
    return null;
  }
  const push = d => {state.push = clamp(state.push + d * .25, -4, 4)};
  return {draw, touch, push, lamp: () => flip('lamp')};
}
