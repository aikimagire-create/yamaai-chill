// 部屋: 舞台の書割のように、板絵を奥から手前へ重ねた一室。
// 座標は幅・高さを 0〜1 とした割合。layer(深さ, 絵) が一枚の板で、深いほど小さく、手前ほど大きくずれる。
function makeRoom({g, css, mix, clamp, smooth, rnd, glow, sound}) {
  const TAU = Math.PI * 2, hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const WIN = {x: .36, y: .1, w: .555, h: .39};
  const SPINES = ['#b0647a', '#5f938c', '#8074ad', '#c79a4c', '#d9cec6', '#5d78a8', '#a9564f', '#94a27a'].map(hex);
  const state = {lamp: {k: 0, want: null}, pc: {k: 1, want: 1}, curtain: {k: 0, want: 0}, auto: null, cat: -99, cup: -99, book: null, spin: -99, hum: -99, notes: [], next: 0, doze: {k: 0}, cam: 0, push: 0, joy: 0};
  let W = 0, H = 0, amb = [1, 1, 1], cam = 0;
  const X = u => u * W, Y = v => v * H;
  const C = (c, a = 1, k = 1) => css((typeof c === 'string' ? hex(c) : c).map((v, i) => Math.min(255, v * amb[i] * k)), a);
  const layer = (depth, paint) => {g.save(); g.translate(cam * depth, 0); paint(); g.restore()};
  const path = (x, y, w, h, r = 0) => {
    g.beginPath();
    if (r && g.roundRect) g.roundRect(X(x), Y(y), X(w), Y(h), r); else g.rect(X(x), Y(y), X(w), Y(h));
  };
  const box = (x, y, w, h, color, r, a = 1, k = 1) => {path(x, y, w, h, r); g.fillStyle = C(color, a, k); g.fill()};
  // 細い線画と、下側に入る二段目の影
  const edge = () => {g.strokeStyle = C('#33213a', .75); g.lineWidth = .8; g.lineJoin = 'round'; g.stroke()};
  const tuck = (x, y, w, h) => {g.fillStyle = 'rgba(44,20,66,.2)'; g.fillRect(X(x), Y(y + h * .72), X(w), Y(h * .3)); g.fillStyle = 'rgba(255,246,236,.16)'; g.fillRect(X(x), Y(y), X(w), 1.2)};
  const cut = (x, y, w, h, color, r, sh = 3) => {
    g.save(); g.translate(sh, sh * .8); path(x, y, w, h, r); g.fillStyle = 'rgba(30,16,40,.2)'; g.fill(); g.restore();
    path(x, y, w, h, r); g.fillStyle = C(color); g.fill();
    g.save(); g.clip(); tuck(x, y, w, h); g.restore(); path(x, y, w, h, r); edge();
  };
  const shape = (color, draw, sh = 0) => {
    if (sh) {g.save(); g.translate(sh, sh * .8); g.beginPath(); draw(); g.fillStyle = 'rgba(30,16,40,.2)'; g.fill(); g.restore()}
    g.beginPath(); draw(); g.fillStyle = C(color); g.fill(); edge();
  };
  const pts = list => () => {list.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.closePath()};
  const oval = (x, y, rx, ry, color, a = 1) => {g.beginPath(); g.ellipse(X(x), Y(y), X(rx), X(ry), 0, 0, TAU); g.fillStyle = C(color, a); g.fill()};
  const wire = (color, width, draw) => {g.beginPath(); draw(); g.strokeStyle = C(color); g.lineWidth = X(width); g.lineCap = g.lineJoin = 'round'; g.stroke()};
  const ease = (o, to) => o.k += (to - o.k) * .1;

  // 本棚の中身は一度だけ決める
  const ROWS = [.285, .42, .555, .69], ROW = .118, books = [];
  ROWS.forEach((y, row) => {
    let x = .036;
    for (let i = 0; x < .232; i++) {
      const n = row * 40 + i, w = .013 + rnd(n) * .011;
      if ((row === 1 && x > .15) || (row === 3 && x < .115) || (row === 2 && x > .095 && x < .165)) {x += .014; continue}
      if (x + w > .246) break;
      books.push({x, w, row, h: ROW * (.62 + rnd(n + 7) * .3), color: SPINES[Math.floor(rnd(n + 3) * SPINES.length)]});
      x += w + .0015;
    }
  });

  function wall(s, night, lamp) {
    box(-.05, 0, 1.1, .82, '#cfb6be');
    for (let i = 0; i < 14; i++) box(-.05 + i * .08, 0, .04, .64, '#d6c0c6', 0, .55);
    box(-.05, .64, 1.1, .16, '#ddd0ce');
    box(-.05, .635, 1.1, .012, '#eee6e2');
    for (let i = 0; i < 9; i++) {path(-.03 + i * .125, .665, .1, .11, 3); g.strokeStyle = C('#b5a2a8'); g.lineWidth = 1; g.stroke()}
    box(-.05, .79, 1.1, .014, '#eee6e2');
    // 掛け時計: 景色の時刻を指す
    const cx = X(.135), cy = Y(.135), r = X(.052);
    g.fillStyle = 'rgba(30,16,40,.16)'; g.beginPath(); g.arc(cx + 2, cy + 2, r, 0, TAU); g.fill();
    g.fillStyle = C('#c4708a'); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    g.fillStyle = C('#eae1dc'); g.beginPath(); g.arc(cx, cy, r * .8, 0, TAU); g.fill();
    for (const [turn, len, w] of [[state.t / 12, .42, .009], [state.t % 1, .62, .006]])
      wire('#5b4760', w, () => {g.moveTo(cx, cy); g.lineTo(cx + Math.sin(turn * TAU) * r * len, cy - Math.cos(turn * TAU) * r * len)});
    // 写真
    for (const [x, y, a, c] of [[.285, .36, -.08, '#6a9e96'], [.292, .455, .07, '#cf9c4c'], [.28, .55, -.03, '#8c80b8']]) {
      g.save(); g.translate(X(x), Y(y)); g.rotate(a);
      g.fillStyle = 'rgba(30,16,40,.15)'; g.fillRect(-X(.024) + 1.5, -X(.028) + 1.5, X(.048), X(.058));
      g.fillStyle = C('#eae1dc'); g.fillRect(-X(.024), -X(.028), X(.048), X(.058));
      g.fillStyle = C(c); g.fillRect(-X(.019), -X(.023), X(.038), X(.037));
      g.fillStyle = C('#ffffff', .6); g.beginPath(); g.moveTo(-X(.019), X(.014)); g.lineTo(-X(.004), -X(.008)); g.lineTo(X(.007), X(.006)); g.lineTo(X(.012), 0); g.lineTo(X(.019), X(.014)); g.fill();
      g.restore();
    }
  }

  function windowView(outside, s, night) {
    const {x, y, w, h} = WIN;
    g.save(); path(x, y, w, h); g.clip(); outside(state.view); g.restore();
    // 窓枠
    const f = (a, b, c, d) => box(a, b, c, d, '#eae1dc');
    f(x - .014, y - .012, w + .028, .015); f(x - .014, y, .017, h); f(x + w - .003, y, .017, h); f(x, y + h - .01, w, .012);
    f(x + w / 2 - .007, y, .014, h); f(x, y + h * .3, w, .008);
    g.fillStyle = css([255, 255, 255], .1 * (1 - night * .5));
    for (const k of [.06, .56]) {g.beginPath(); g.moveTo(X(x + w * (k + .16)), Y(y)); g.lineTo(X(x + w * (k + .28)), Y(y)); g.lineTo(X(x + w * (k + .1)), Y(y + h)); g.lineTo(X(x + w * (k - .02)), Y(y + h)); g.fill()}
    cut(x - .035, y + h, w + .07, .02, '#eae1dc', 3, 2);
  }

  function cat(s, real) {
    const x = X(.492), y = Y(WIN.y + WIN.h + .003), u = X(.046), awake = real - state.cat < 3, breath = 1 + Math.sin(s * 1.5) * .025;
    const fur = '#6d6379', dark = '#51485e';
    g.save(); g.translate(x, y);
    const wag = Math.sin(s * (awake ? 6 : .9)) * (awake ? .5 : .2);
    g.strokeStyle = C(dark); g.lineWidth = u * .24; g.lineCap = 'round';
    g.beginPath(); g.moveTo(u * .85, -u * .15); g.quadraticCurveTo(u * 1.5, u * .1, u * (1.35 + wag * .3), u * (.95 - Math.abs(wag) * .3)); g.stroke();
    g.fillStyle = C(fur); g.beginPath(); g.ellipse(u * .2, -u * .4, u * 1.02, u * .43 * breath, 0, 0, TAU); g.fill();
    g.fillRect(-u * .7, -u * .35, u * 1.7, u * .35);
    const hy = awake ? -u * .95 : -u * .6;
    g.beginPath(); g.moveTo(-u * 1.12, hy - u * .2); g.lineTo(-u * 1.02, hy - u * .75); g.lineTo(-u * .66, hy - u * .42); g.lineTo(-u * .5, hy - u * .42); g.lineTo(-u * .16, hy - u * .75); g.lineTo(-u * .06, hy - u * .2); g.fill();
    g.beginPath(); g.ellipse(-u * .59, hy, u * .5, u * .38, 0, 0, TAU); g.fill();
    g.fillStyle = C('#eae1dc'); g.beginPath(); g.ellipse(-u * .59, hy + u * .2, u * .24, u * .16, 0, 0, TAU); g.fill();
    g.strokeStyle = g.fillStyle = C('#3a3045'); g.lineWidth = 1.1;
    for (const e of [-.82, -.36]) {
      g.beginPath();
      if (awake) {g.arc(u * e, hy - u * .02, u * .085, 0, TAU); g.fill()} else {g.arc(u * e, hy - u * .04, u * .1, .2, Math.PI - .2); g.stroke()}
    }
    g.fillStyle = C('#c4708a'); g.beginPath(); g.arc(-u * .59, hy + u * .12, u * .06, 0, TAU); g.fill();
    g.restore();
  }

  function curtains(s) {
    const top = .07, low = .565, k = state.curtain.k, sway = Math.sin(s * .7) * .004 * (1 - k * .6);
    wire('#b98a6d', .012, () => {g.moveTo(X(.315), Y(top)); g.lineTo(X(.965), Y(top))});
    for (const x of [.312, .968]) oval(x, top, .013, .013, '#b98a6d');
    for (const side of [1, -1]) {
      const from = side > 0 ? .325 : .955, w = .075 + .243 * k, folds = 5;
      const at = (i, bottom) => from + side * (w * i / folds + (bottom ? sway * i : 0));
      const outline = () => {
        g.moveTo(X(at(0)), Y(top)); g.lineTo(X(at(folds)), Y(top)); g.lineTo(X(at(folds, 1)), Y(low));
        for (let i = folds; i > 0; i--) g.quadraticCurveTo(X((at(i, 1) + at(i - 1, 1)) / 2), Y(low + .014), X(at(i - 1, 1)), Y(low));
        g.closePath();
      };
      shape('#8b80af', outline, 3);
      for (let i = 0; i < folds; i++) shape(i % 2 ? '#756b9b' : '#9d92c0', () => {
        g.moveTo(X(at(i + .5)), Y(top)); g.lineTo(X(at(i + 1)), Y(top)); g.lineTo(X(at(i + 1, 1)), Y(low)); g.lineTo(X(at(i + .5, 1)), Y(low + .006));
      });
    }
  }

  function garland(s, lamp) {
    const sag = u => .028 + .03 * Math.sin(Math.PI * ((u * 4) % 1));
    g.beginPath(); for (let i = 0; i <= 80; i++) g.lineTo(X(i / 80), Y(sag(i / 80))); g.strokeStyle = C('#8d7480'); g.lineWidth = 1; g.stroke();
    for (let i = 0; i < 20; i++) {
      const u = (i + .5) / 20, x = X(u), y = Y(sag(u)) + 3, on = lamp * (.75 + .25 * Math.sin(s * 1.3 + i * 2));
      if (on > .05) glow(g, x, y, X(.045), [255, 205, 130], .42 * on);
      g.fillStyle = css(mix(hex('#f3e4d2').map((v, j) => v * amb[j]), [255, 232, 180], on)); g.beginPath(); g.ellipse(x, y, 2.1, 2.8, 0, 0, TAU); g.fill();
    }
  }

  function shelf(real) {
    // 棚の上の観葉植物と箱
    cut(.155, .222, .085, .036, '#6a9e96', 2, 2);
    box(.155, .236, .085, .006, '#eae1dc');
    for (const [a, l] of [[-1.1, .05], [-.6, .068], [-.15, .078], [.35, .072], [.85, .052]]) {
      const x = X(.075), y = Y(.232), ex = x + Math.sin(a) * X(l), ey = y - Math.cos(a) * X(l), nx = Math.cos(a) * X(.017), ny = Math.sin(a) * X(.017);
      shape(a > 0 ? '#4d8069' : '#639a7c', () => {g.moveTo(x, y); g.quadraticCurveTo((x + ex) / 2 - nx, (y + ey) / 2 - ny, ex, ey); g.quadraticCurveTo((x + ex) / 2 + nx, (y + ey) / 2 + ny, x, y)});
    }
    shape('#b87862', pts([[.045, .222], [.105, .222], [.097, .258], [.053, .258]]), 2);
    cut(.012, .255, .252, .565, '#9c6e56', 4, 5);
    ROWS.forEach(y => {box(.028, y - .012, .22, ROW + .012, '#513841'); box(.028, y - .012, .22, .03, '#37252f', 0, .7)});
    books.forEach((b, i) => {
      const floor = ROWS[b.row] + ROW, k = state.book && state.book.i === i ? clamp((real - state.book.t) / 1.8) : 1, up = Math.sin(Math.PI * k);
      g.save();
      if (up > .01 && k < 1) {g.translate(X(b.x + b.w / 2), Y(floor)); g.rotate(up * .16); g.translate(-X(b.x + b.w / 2), -Y(floor) - up * Y(.03))}
      box(b.x, floor - b.h, b.w, b.h, b.color, 1);
      box(b.x + b.w * .68, floor - b.h, b.w * .32, b.h, '#2a1a35', 0, .28); path(b.x, floor - b.h, b.w, b.h, 1); edge();
      box(b.x + b.w * .15, floor - b.h * .82, b.w * .7, .006, '#eae1dc', 0, .75);
      box(b.x + b.w * .15, floor - b.h * .2, b.w * .7, .004, '#5b4760', 0, .35);
      g.restore();
    });
    // くまのぬいぐるみ
    const bx = .198, by = ROWS[1] + ROW;
    for (const d of [-.02, .02]) oval(bx + d, by - .072, .011, .011, '#a07252');
    oval(bx, by - .02, .03, .025, '#b98a68'); oval(bx, by - .056, .026, .023, '#b98a68'); oval(bx, by - .05, .011, .008, '#f7e3cc');
    for (const d of [-.01, .01]) oval(bx + d, by - .06, .003, .003, '#4a3340');
    oval(bx, by - .053, .004, .003, '#4a3340');
    // 小さな地球儀と収納箱
    const gy = ROWS[2] + ROW;
    box(.12, gy - .02, .006, .02, '#cf9c4c'); box(.106, gy - .006, .034, .006, '#cf9c4c'); oval(.123, gy - .043, .026, .026, '#7f9fd0'); oval(.116, gy - .049, .011, .008, '#a9d1b2'); oval(.133, gy - .036, .008, .01, '#a9d1b2');
    box(.034, ROWS[3] + .04, .078, ROW - .04, '#b57f90', 3); box(.062, ROWS[3] + .068, .022, .008, '#eae1dc', 2);
    ROWS.forEach(y => box(.022, y + ROW, .232, .014, '#b48468'));
  }

  function lampShade(lamp) {
    wire('#8d7480', .004, () => {g.moveTo(X(.3), 0); g.lineTo(X(.3), Y(.15))});
    if (lamp > .02) glow(g, X(.29), Y(.215), X(.32), [255, 200, 125], .22 * lamp);
    const color = mix(hex('#cf9c4c').map((v, i) => v * amb[i]), [255, 222, 150], lamp * .8);
    g.fillStyle = css(color); g.beginPath(); g.moveTo(X(.282), Y(.15)); g.quadraticCurveTo(X(.25), Y(.17), X(.24), Y(.212)); g.lineTo(X(.36), Y(.212)); g.quadraticCurveTo(X(.35), Y(.17), X(.318), Y(.15)); g.fill(); edge();
    g.fillStyle = css(mix(hex('#fff2d8').map((v, i) => v * amb[i]), [255, 247, 220], lamp)); g.beginPath(); g.ellipse(X(.3), Y(.213), X(.026), X(.013), 0, 0, Math.PI); g.fill();
  }

  function floor(low, night) {
    box(-.05, .804, 1.1, .2, '#a27258');
    for (let i = 0; i < 4; i++) box(-.05, .815 + i * i * .018, 1.1, .003, '#74483a', 0, .6);
    for (let i = 0; i < 9; i++) box(rnd(i + 5), [.804, .815, .833, .887][i % 4], .004, [.011, .018, .054, .113][i % 4], '#74483a', 0, .5);
    g.beginPath(); g.ellipse(X(.6), Y(.91), X(.4), Y(.062), 0, 0, TAU); g.fillStyle = C('#a87d95'); g.fill();
    g.beginPath(); g.ellipse(X(.6), Y(.91), X(.36), Y(.052), 0, 0, TAU); g.strokeStyle = C('#eae1dc', .8); g.lineWidth = 2; g.stroke();
    // 窓から落ちる光
    const sun = clamp((state.t - 6) / 12), lean = (.5 - sun) * .5, a = (.16 * (1 - night) * (1 - state.curtain.k) * (1 - Math.abs(sun - .5)) + .07 * night * (1 - state.curtain.k));
    g.fillStyle = css(mix(low, [255, 255, 255], .4), a);
    for (const k of [0, .285]) {g.beginPath(); pts([[.4 + k + lean * .4, .81], [.65 + k + lean * .4, .81], [.6 + k + lean, .97], [.31 + k + lean, .97]])(); g.fill()}
  }

  function desk(s, real, P, night) {
    const pc = state.pc.k, [top, low, far] = P;
    // 机の奥の影と脚
    box(.485, .69, .5, .125, '#5b4760', 0, .22);
    for (const x of [.482, .965]) cut(x, .685, .016, .15, '#eae1dc', 1, 2);
    // 足元のPC
    cut(.862, .705, .088, .122, '#eae1dc', 4, 3); box(.87, .714, .072, .104, '#3a3045', 3);
    [.742, .79].forEach((y, i) => {
      const hue = mix([255, 140, 190], [130, 190, 255], .5 + .5 * Math.sin(s * .8 + i * 1.8));
      if (pc > .05) glow(g, X(.906), Y(y), X(.06), hue, .5 * pc);
      g.strokeStyle = css(mix(hex('#51485e').map((v, j) => v * amb[j]), hue, pc)); g.lineWidth = 2; g.beginPath(); g.arc(X(.906), Y(y), X(.021), 0, TAU); g.stroke();
      for (let b = 0; b < 3; b++) {const a = b * TAU / 3 + s * 5 * pc; g.beginPath(); g.moveTo(X(.906), Y(y)); g.lineTo(X(.906) + Math.cos(a) * X(.016), Y(y) + Math.sin(a) * X(.016)); g.stroke()}
    });
    // リングライト
    wire('#5b4760', .007, () => {g.moveTo(X(.92), Y(.663)); g.lineTo(X(.92), Y(.575))}); box(.895, .656, .05, .008, '#5b4760', 2);
    if (pc > .05) glow(g, X(.92), Y(.53), X(.15), [255, 236, 214], .4 * pc * (.35 + .65 * night));
    g.lineWidth = X(.016); g.strokeStyle = css(mix(hex('#efe3e0').map((v, i) => v * amb[i]), [255, 248, 236], pc)); g.beginPath(); g.arc(X(.92), Y(.53), X(.045), 0, TAU); g.stroke();
    // モニター
    g.save(); g.translate(X(.03), 0);
    box(.708, .605, .024, .055, '#5b4760'); cut(.68, .656, .08, .008, '#5b4760', 2, 1);
    if (pc > .05) glow(g, X(.72), Y(.53), X(.26), [170, 150, 255], .34 * pc * (.3 + .7 * night));
    cut(.598, .452, .244, .158, '#3a3045', 5, 4);
    const m = {x: .607, y: .461, w: .226, h: .139};
    g.save(); path(m.x, m.y, m.w, m.h, 2); g.clip();
    g.fillStyle = C('#241d31'); g.fill();
    g.globalAlpha = pc;
    const px = (a, b, c, d, color, r = 0) => {path(m.x + a * m.w, m.y + b * m.h, c * m.w, d * m.h, r); g.fillStyle = color; g.fill()};
    px(0, 0, 1, 1, '#2b2350');
    // 配信画面: 左に映像、右にコメント
    const sky = g.createLinearGradient(0, Y(m.y), 0, Y(m.y + m.h * .75)); sky.addColorStop(0, css(mix(top, [130, 110, 220], .35))); sky.addColorStop(1, css(mix(low, [255, 190, 200], .3)));
    px(.03, .05, .62, .7, sky, 2);
    g.fillStyle = css(mix(far, [90, 70, 150], .4)); g.beginPath(); pts([[.03, .75], [.03, .58], [.18, .4], [.3, .56], [.42, .32], [.65, .62], [.65, .75]].map(([a, b]) => [m.x + a * m.w, m.y + b * m.h]))(); g.fill();
    px(.05, .09, .16, .1, '#f0506e', 2); px(.07, .125, .03, .035, '#ffffff', 2); px(.12, .13, .07, .025, '#ffffff', 1);
    for (let i = 0; i < 6; i++) {
      const roll = (i + s * .35) % 6, n = Math.floor(s * .35 + i - roll + .5) + i * 7, y = .72 - roll * .12;
      if (y < .04) continue;
      px(.69, y, .035, .05, css(SPINES[Math.abs(n) % 6])); px(.74, y + .008, .09 + rnd(n) * .13, .032, 'rgba(255,255,255,.75)', 1);
    }
    for (let i = 0; i < 26; i++) {const v = .03 + .11 * Math.abs(Math.sin(s * 2.1 + i * .9) * Math.sin(s * 1.3 + i * .37)); px(.03 + i * .0365, .94 - v, .022, v, css(mix([255, 150, 190], [140, 200, 255], i / 25)), 1)}
    g.globalAlpha = 1; g.restore();
    cut(.707, .438, .026, .014, '#3a3045', 2, 0); if (pc > .5) {g.fillStyle = '#7cf0b0'; g.beginPath(); g.arc(X(.72), Y(.445), 1.2, 0, TAU); g.fill()}
    g.restore();
    // マイクとアーム
    wire('#5b4760', .008, () => {g.moveTo(X(.507), Y(.662)); g.lineTo(X(.497), Y(.555)); g.lineTo(X(.553), Y(.52))});
    for (const [x, y] of [[.497, .555], [.507, .66]]) oval(x, y, .008, .008, '#c4708a');
    g.save(); g.translate(X(.56), Y(.55)); g.rotate(.18); g.fillStyle = C('#5b4760'); g.beginPath(); g.ellipse(0, -X(.012), X(.019), X(.033), 0, 0, TAU); g.fill();
    g.strokeStyle = C('#8c80b8'); g.lineWidth = 1; for (const d of [-.03, -.018, -.006]) {g.beginPath(); g.moveTo(-X(.015), X(d)); g.lineTo(X(.015), X(d)); g.stroke()} g.restore();
    // 天板と小物
    cut(.468, .662, .53, .024, '#8a6152', 3, 4); box(.468, .679, .53, .007, '#644238', 2);
    cut(.522, .651, .085, .011, '#eae1dc', 2, 1); shape('#d392a4', () => g.ellipse(X(.782), Y(.659), X(.013), Y(.006), 0, 0, TAU), 1);
    for (let i = 0; i < 8; i++) box(.527 + i * .0098, .6535, .0075, .004, [mix([255, 150, 200], [140, 210, 255], .5 + .5 * Math.sin(s + i * .7))][0], 0, .4 + .6 * pc);
  }

  // 女の子: 座面の中心を原点に、u = 幅の1% で描く。頭の高さおよそ11uの5〜6頭身
  function girl(s, x) {
    const knit = '#d9cdc9', knitD = '#ab9bab', knitL = '#efe6e0', skin = '#edc4b0', skinD = '#c9948c', hair = '#463a5c', hairD = '#2c2340', hairL = '#75648f', pants = '#5a5672', pantsD = '#423d58';
    const doze = state.doze.k, joy = state.joy, busy = (1 - doze) * state.pc.k, u = X(.01), rim = state.rim;
    const tap = n => Math.max(0, Math.sin(s * 9 + n)) * Math.max(0, Math.sin(s * .9 + n * .3)) * busy;
    const breath = Math.sin(s * 1.2) * .16, lean = (Math.sin(s * .42) * .012 * (1 - joy) + Math.sin(s * 3.2) * .035 * joy);
    // 曲線の列 [x,y] または [cx1,cy1,cx2,cy2,x,y] を u 単位でたどる
    const trace = (list, m = 1) => {g.beginPath(); list.forEach((p, i) => i ? p.length > 2 ? g.bezierCurveTo(m * p[0] * u, p[1] * u, m * p[2] * u, p[3] * u, m * p[4] * u, p[5] * u) : g.lineTo(m * p[0] * u, p[1] * u) : g.moveTo(m * p[0] * u, p[1] * u))};
    const fill = (list, color, line = true, a = 1, m = 1) => {trace(list, m); g.closePath(); g.fillStyle = C(color, a); g.fill(); if (line) edge()};
    const ink = (list, color, w, a = 1, m = 1) => {trace(list, m); g.strokeStyle = C(color, a); g.lineWidth = w * u; g.lineCap = g.lineJoin = 'round'; g.stroke()};
    const shine = (list, w, a, m = 1) => {trace(list, m); g.globalCompositeOperation = 'screen'; g.strokeStyle = css(rim, a); g.lineWidth = w * u; g.lineCap = 'round'; g.stroke(); g.globalCompositeOperation = 'source-over'};
    g.save(); g.translate(X(x), Y(.8));
    // ひざ下
    for (const m of [-1, 1]) {
      fill([[1.4, 1], [1.5, 5, 1.9, 8, 2.1, 10.2], [5, 10.2], [5.4, 7, 5.6, 4, 5.4, 1]], pants, true, 1, m);
      fill([[1.4, 1], [1.5, 5, 1.9, 8, 2.1, 10.2], [3.2, 10.2], [2.8, 7, 3, 4, 3.2, 1]], pantsD, false, 1, m);
      fill([[2.1, 10], [1.7, 11.6, 2, 12.4, 3.4, 12.5], [5.2, 12.5, 5.8, 11.6, 5, 10]], '#eae1dc', true, 1, m);
    }
    // 腕: 肩からひじ、机の上の手へ
    const arm = (m, ex, ey, hx, hy) => {
      const line = [[m * 6.6, -15.4], [m * 9.2, -13.4, ex, ey - 2.4, ex, ey], [ex, ey + 1.4, hx + m * .9, hy + 5.6, hx + m * .3, hy + 3]];
      ink(line, '#33213a', 4.3, .9); ink(line, knitD, 3.8); ink(line.map(p => p.map((v, i) => i % 2 ? v - .45 : v + .4)), knit, 2.7);
      ink([[ex - m * 1.6, ey - 1.2], [ex - m * .4, ey - .2, ex + m * .4, ey, ex + m * 1.3, ey - .5]], '#7f6f86', .28, .8);
      ink([[ex - m * 1.5, ey + .4], [ex - m * .2, ey + 1, ex + m * .6, ey + .8, ex + m * 1.2, ey + .3]], '#7f6f86', .24, .7);
      // 袖口、手の甲、指。机に伏せて見えるよう縦につぶす
      g.save(); g.translate(0, (hy + 2.1) * u); g.scale(1, .56); g.translate(0, -(hy + 2.1) * u);
      for (let i = 0; i < 4; i++) {const a = [[hx - .95 + i * .62, hy + .1], [hx - 1.15 + i * .74, hy - 1.7 + Math.abs(i - 1.5) * .25 + tap(i * 2.1) * .55]]; ink(a, '#33213a', .82); ink(a, i % 2 ? skin : skinD, .56)}
      fill([[hx - 1.35, hy + 2], [hx - 1.6, hy + .6, hx - 1.3, hy - .4, hx, hy - .5], [hx + 1.3, hy - .4, hx + 1.6, hy + .6, hx + 1.35, hy + 2]], skin);
      ink([[hx - m * 1.5, hy + 1], [hx - m * 2, hy + .4]], skin, .6);
      g.restore();
      ink([[hx - 1.35, hy + 2.1], [hx + 1.45, hy + 2.1]], '#33213a', 1.35); ink([[hx - 1.35, hy + 2.1], [hx + 1.45, hy + 2.1]], knitL, .95);
      shine([[ex + m * 1.7, ey - 1.6], [ex + m * 2, ey + .4, hx + m * 2.6, hy + 5, hx + m * 1.9, hy + 2.8]], .32, .6);
    };
    arm(-1, -12, -8, -8.9, -15.7);
    arm(1, 12.4, -8.2, 13.6 + Math.sin(s * .7) * .6 * busy, -15.6);
    // 上体
    g.rotate(lean + doze * .03);
    const body = [[-2.4, -19.4 - breath], [-4.6, -18.8, -8.6, -18.2, -8.9, -15], [-9, -11.5, -7.2, -9.5, -7.3, -6.5], [-7.4, -4, -8.6, -2, -8.2, 1.4], [8.2, 1.4], [8.6, -2, 7.4, -4, 7.3, -6.5], [7.2, -9.5, 9, -11.5, 8.9, -15], [8.6, -18.2, 4.6, -18.8, 2.4, -19.4 - breath]];
    fill(body, knit);
    g.save(); trace(body); g.closePath(); g.clip();
    fill([[-10, -19], [-3.5, -18], [-5.4, -13, -4.6, -8, -5.4, -3], [-4.6, 2], [-10, 2]], knitD, false, .75);
    fill([[-4, -4], [0, -2.4, 4, -2.6, 8.6, -6], [8.6, 2], [-6, 2]], knitD, false, .75);
    fill([[5.6, -17.6], [7, -13, 5.8, -10, 6.2, -6.6], [9, -6.6], [9.4, -17]], knitL, false, .6);
    for (const l of [[[6.8, -11.5], [5, -10.6, 3.6, -9, 3, -7]], [[-6.8, -11], [-5, -10, -3.8, -8.4, -3.4, -6.4]], [[7, -6.2], [4.4, -5, 2, -4.4, -.6, -4.6]], [[-7, -5.4], [-5, -4.2, -3, -3.6, -1, -3.8]]]) ink(l, '#7f6f86', .26, .75);
    g.restore();
    shine([[8.7, -15.6], [8.7, -12, 7.2, -9.6, 7.3, -6.6]], .4, .7); shine([[4.6, -18.7], [7, -18.2, 8.6, -17.4, 8.8, -15]], .45, .8);
    // フード
    fill([[-5.6, -17.2], [-5.8, -20, -2.6, -20.4, 0, -20.4], [2.6, -20.4, 5.8, -20, 5.6, -17.2], [4.4, -14.4, 1.6, -13.4, 0, -13.4], [-1.6, -13.4, -4.4, -14.4, -5.6, -17.2]], knitD);
    fill([[-4.4, -17.6], [-3, -19.6, 3, -19.6, 5, -17.4], [3.8, -15.4, 1.4, -14.4, 0, -14.4], [-1.4, -14.4, -3.6, -15.4, -4.4, -17.6]], knit, false);
    // 頭と長い髪: 首を支点にうごき、毛先は少し遅れてゆれる
    const nod = Math.sin(s * 1.7) * .012 * (1 - doze), late = Math.sin(s * .42 - .7) * .5 * (1 - joy) + Math.sin(s * 3.2 - .9) * 1.1 * joy + Math.sin(s * .9) * .15;
    g.translate(0, -20 * u); g.rotate(Math.sin(s * .42) * .03 * (1 - joy) + Math.sin(s * 3.2 + .3) * .06 * joy + doze * .17); g.translate(0, (20 + nod * 14 + doze * .8) * u);
    const t = late, tips = [[6.3 + t, -8.2], [4.9 + t, -10.6], [3.9 + t, -6.6], [2 + t, -9.6], [.5 + t, -5.8], [-1.5 + t, -9.4], [-3 + t, -6.4], [-4.4 + t, -10], [-5.9 + t, -8]];
    const mane = [[0, -32], [5.2, -32, 5.9, -27.6, 5.2, -23.4], [4.9, -20, 6.3 + t * .5, -15, ...tips[0]], ...tips.slice(1).map(([a, b], i) => [a + (i % 2 ? .1 : .9), b + (i % 2 ? -2.4 : 1.6), a + .3, b - 1.2 * (i % 2 ? 1 : -.6), a, b]), [-6.3 + t * .5, -15, -4.9, -20, -5.2, -23.4], [-5.9, -27.6, -5.2, -32, 0, -32]];
    g.save(); g.translate(.5 * u, .9 * u); trace(mane); g.fillStyle = 'rgba(40,20,60,.28)'; g.fill(); g.restore();
    fill(mane, hair);
    g.save(); trace(mane); g.closePath(); g.clip();
    fill([[-7, -33], [-1.6, -33], [-3.8, -28, -2.6, -20, -3.4 + t * .4, -14], [-2.8 + t, -5], [-9, -5]], hairD, false, .85);
    fill([[1.2, -22], [2.2, -18, 1.4, -13, 2.4 + t, -6], [.2 + t, -6], [.6, -13, .2, -18, 1.2, -22]], hairD, false, .7);
    fill([[4.6, -21], [4.2, -17, 5 + t * .6, -13, 4.6 + t, -8], [3.4 + t, -8], [4 + t * .5, -13, 3.4, -17, 4.6, -21]], hairD, false, .5);
    for (const [a, b, c, w] of [[-1, -2.6, -4.6, .22], [.2, 1, 1.4, .26], [1.4, 3, 3.6, .2], [-.4, -.8, -1.2, .16], [2.4, 4.4, 5.6, .16]]) ink([[a, -31.4], [b * 1.4, -28, b * 1.2, -20, c + t * .8, -9]], hairD, w, .9);
    // つやは光の帯を毛束で割る
    ink([[-3.2, -27.6], [-2.5, -28.7, -1.6, -29, -.9, -29]], hairL, .75, .75); ink([[.1, -29.1], [1.2, -29.1, 2, -28.8, 2.7, -28.2]], hairL, .95, .95); ink([[3.2, -27.9], [3.5, -27.6]], hairL, .8, .9);
    for (const [a, b] of [[-2, -28.4], [.9, -28.7], [2.2, -28.1]]) ink([[a, b], [a + .15, b + 1.5]], hairL, .3, .8);
    ink([[2.9, -19], [3.6, -16, 3 + t * .4, -13, 3.4 + t * .8, -10.4]], hairL, .3, .6);
    g.restore();
    shine([[2.4, -31.4], [5.2, -30.2, 5.8, -27, 5.1, -23.4], [4.9, -20, 6.3 + t * .5, -15, 6.3 + t, -8.6]], .42, .95); shine([[-5.2, -23], [-5, -20, -6.1 + t * .5, -15, -6 + t, -9]], .22, .35);
    ink([[5.3, -23], [7, -19, 6.6 + t, -15, 7.3 + t * 1.3, -12]], hair, .22); ink([[-5.2, -22], [-6.8, -18, -6.4 + t, -14, -7.1 + t * 1.3, -11.4]], hair, .22);
    // ヘッドホン
    const band = [[-5.3, -25.6], [-6.1, -34.6, 6.1, -34.6, 5.3, -25.6]];
    ink(band, '#33213a', 1.3); ink(band, '#4e465f', 1); ink([[-1, -32.4], [1.5, -32.6, 3.6, -31.4, 4.5, -29.4]], '#8d83a3', .3);
    for (const m of [-1, 1]) {
      fill([[4.5, -27.8], [5.4, -28.5, 6.9, -28, 7, -25.6], [6.9, -23, 5.4, -22.6, 4.5, -23.2]], '#5a5170', true, 1, m);
      ink([[6.4, -26.7], [6.7, -25.9, 6.6, -25, 6.3, -24.3]], '#c4708a', .5, 1, m);
      if (state.pc.k > .05) glow(g, m * 6.5 * u, -25.5 * u, 3.2 * u, [255, 140, 180], .35 * state.pc.k * (.4 + .6 * state.dark));
    }
    shine([[7, -26.8], [7.1, -25, 6.7, -23.8, 6, -23.1]], .28, .9);
    g.restore();
    // ハミングの音符
    state.notes = state.notes.filter(n => state.real - n.t < 4.2);
    for (const n of state.notes) {
      const k = (state.real - n.t) / 4.2; if (k <= 0) continue;
      const q = X(.0135 + .004 * rnd(n.id)) * Math.min(1, k * 7), side = n.id % 2 ? 1 : -1;
      g.save(); g.translate(X(x + side * (.07 + .07 * k + .03 * rnd(n.id + 5)) + Math.sin(k * 7 + n.id) * .014), Y(.53 - .2 * k)); g.rotate(Math.sin(k * 6 + n.id) * .22);
      g.globalAlpha = Math.min(1, (1 - k) * 2.2);
      const mark = (color, w) => {
        g.fillStyle = g.strokeStyle = color; g.lineCap = g.lineJoin = 'round';
        const head = hx => {g.beginPath(); g.ellipse(hx, 0, q * .62 + w, q * .46 + w, -.35, 0, TAU); g.fill()};
        g.lineWidth = q * .26 + w * 2; g.beginPath(); head(0);
        g.beginPath(); g.moveTo(q * .55, -q * .1); g.lineTo(q * .55, -q * 2.2);
        if (n.id % 3) {g.quadraticCurveTo(q * .8, -q * 1.5, q * 1.45, -q * 1.15); g.stroke()}
        else {g.lineTo(q * 2.25, -q * 2.55); g.lineTo(q * 2.25, -q * .45); g.stroke(); head(q * 1.7)}
      };
      mark('rgba(70,45,80,.55)', 1.3); mark(css([[255, 236, 170], [255, 190, 208], [178, 236, 216]][n.id % 3]), 0);
      g.restore();
    }
    // うたたね
    if (doze > .3) for (let i = 0; i < 3; i++) {
      const k = (s * .16 + i / 3) % 1; g.fillStyle = css([255, 255, 255], .75 * doze * Math.sin(Math.PI * k));
      g.font = `${Math.round(X(.022 + .016 * k))}px "Zen Maru Gothic",sans-serif`; g.fillText('z', X(x + .075 + .035 * k + Math.sin(k * 6) * .006), Y(.5 - .075 * k));
    }
  }

  function chair(s, real) {
    const k = clamp((real - state.spin) / 2.4), swing = Math.sin(k * TAU * 2) * (1 - k), x = .64, frame = '#4b435c', dark = '#352d46';
    g.fillStyle = 'rgba(30,12,44,.34)'; g.beginPath(); g.ellipse(X(x), Y(.922), X(.13), Y(.017), 0, 0, TAU); g.fill();
    wire(dark, .013, () => {for (const d of [-.1, -.05, .05, .1]) {g.moveTo(X(x), Y(.888)); g.lineTo(X(x + d), Y(.914))}});
    for (const d of [-.1, -.05, .05, .1]) oval(x + d, .92, .009, .009, '#241c33');
    g.save(); g.translate(X(x), Y(.86)); g.rotate(swing * .03); g.scale(1 - Math.abs(swing) * .08, 1); g.translate(-X(x), -Y(.86));
    girl(s, x);
    cut(x - .009, .82, .018, .068, frame, 2, 0);
    cut(x - .088, .797, .176, .024, frame, 7, 3);
    for (const d of [-1, 1]) {wire(dark, .009, () => {g.moveTo(X(x + d * .084), Y(.808)); g.lineTo(X(x + d * .104), Y(.795)); g.lineTo(X(x + d * .104), Y(.757))}); cut(x + d * .104 - .012, .75, .024, .01, dark, 3, 1)}
    // 低めのメッシュの背もたれ
    const back = () => {g.beginPath(); g.moveTo(X(x - .066), Y(.722)); g.quadraticCurveTo(X(x), Y(.706), X(x + .066), Y(.722)); g.quadraticCurveTo(X(x + .086), Y(.755), X(x + .064), Y(.795)); g.quadraticCurveTo(X(x), Y(.803), X(x - .064), Y(.795)); g.quadraticCurveTo(X(x - .086), Y(.755), X(x - .066), Y(.722)); g.closePath()};
    back(); g.fillStyle = C('#5a5170', .9); g.fill();
    g.save(); g.clip(); g.strokeStyle = C(dark, .55); g.lineWidth = .6; g.beginPath();
    for (let i = -9; i <= 9; i++) {g.moveTo(X(x + i * .0095), Y(.7)); g.lineTo(X(x + i * .0095), Y(.81))} for (let i = 0; i < 10; i++) {g.moveTo(X(x - .09), Y(.71 + i * .0095)); g.lineTo(X(x + .09), Y(.71 + i * .0095))} g.stroke();
    g.fillStyle = 'rgba(30,12,50,.3)'; g.fillRect(X(x - .09), Y(.7), X(.06), Y(.11)); g.restore();
    back(); g.strokeStyle = C(dark); g.lineWidth = X(.0085); g.stroke();
    g.globalCompositeOperation = 'screen'; g.strokeStyle = css(state.rim, .5); g.lineWidth = X(.003); g.beginPath(); g.moveTo(X(x + .02), Y(.7105)); g.quadraticCurveTo(X(x + .05), Y(.713), X(x + .068), Y(.721)); g.quadraticCurveTo(X(x + .088), Y(.755), X(x + .068), Y(.79)); g.stroke(); g.globalCompositeOperation = 'source-over';
    wire(dark, .012, () => {g.moveTo(X(x), Y(.785)); g.lineTo(X(x), Y(.812))});
    cut(x - .03, .74, .06, .012, '#c4708a', 4, 0);
    g.restore();
  }

  function table(s, real, night, lamp) {
    // いちばん手前の板: ローテーブルとコーヒー
    g.fillStyle = 'rgba(30,16,40,.2)'; g.beginPath(); g.ellipse(X(.25), Y(.99), X(.27), Y(.03), 0, 0, TAU); g.fill();
    for (const x of [.06, .41]) shape('#5c3c34', pts([[x, .92], [x + .028, .92], [x + (x < .2 ? .006 : .034), 1.02], [x + (x < .2 ? -.016 : .056), 1.02]]));
    shape('#7a5041', () => g.ellipse(X(.25), Y(.922), X(.262), Y(.036), 0, 0, TAU), 4);
    shape('#ab7a5e', () => g.ellipse(X(.25), Y(.911), X(.262), Y(.036), 0, 0, TAU)); edge();
    // 開いた本
    for (const d of [-1, 1]) shape(d < 0 ? '#eae1dc' : '#f3e6dc', pts([[.115, .908], [.115 + d * .072, .899], [.115 + d * .082, .921], [.115, .931]]), 1);
    for (let i = 0; i < 3; i++) for (const d of [-1, 1]) wire('#c9b5ae', .003, () => {g.moveTo(X(.115 + d * .014), Y(.913 + i * .005)); g.lineTo(X(.115 + d * .062), Y(.907 + i * .005))});
    // マカロン
    shape('#eae1dc', () => g.ellipse(X(.415), Y(.913), X(.058), Y(.0105), 0, 0, TAU), 2);
    for (const [x, y, c] of [[.392, .901, '#d392a4'], [.437, .901, '#8fbfb2'], [.415, .881, '#9d92c0']]) {box(x - .022, y - .012, .044, .01, c, 5); box(x - .019, y - .003, .038, .004, '#eae1dc'); box(x - .022, y, .044, .009, c, 4)}
    // コーヒー
    const cx = .272, y = .905, pour = real - state.cup, more = pour < 6 ? Math.sin(Math.PI * clamp(pour / 6)) : 0;
    shape('#8a6152', () => g.ellipse(X(cx), Y(y + .008), X(.07), Y(.0125), 0, 0, TAU), 2);
    wire('#eae1dc', .013, () => g.arc(X(cx + .046), Y(y - .036), X(.02), -1.5, 1.7));
    shape('#eae1dc', () => {g.moveTo(X(cx - .046), Y(y - .062)); g.lineTo(X(cx + .046), Y(y - .062)); g.quadraticCurveTo(X(cx + .046), Y(y + .007), X(cx + .02), Y(y + .008)); g.lineTo(X(cx - .02), Y(y + .008)); g.quadraticCurveTo(X(cx - .046), Y(y + .007), X(cx - .046), Y(y - .062)); g.closePath()}, 3);
    shape('#eadcd4', () => g.ellipse(X(cx), Y(y - .062), X(.046), Y(.0105), 0, 0, TAU)); shape('#7a4a35', () => g.ellipse(X(cx), Y(y - .0605), X(.04), Y(.0078), 0, 0, TAU));
    shape('#c4708a', () => {const hx = X(cx), hy = Y(y - .024), r = X(.011); g.moveTo(hx, hy + r * 1.3); g.bezierCurveTo(hx - r * 2.4, hy - r * .3, hx - r * 1.1, hy - r * 1.7, hx, hy - r * .5); g.bezierCurveTo(hx + r * 1.1, hy - r * 1.7, hx + r * 2.4, hy - r * .3, hx, hy + r * 1.3)});
    for (let i = 0; i < 12; i++) {
      const k = (i / 12 + s * .09) % 1, x = X(cx) + Math.sin(k * 5 + s * .5 + (i % 2) * 2.4) * X(.018) * (.3 + k), r = X(.007 + .016 * k);
      g.fillStyle = C([255, 255, 255], (.2 + .25 * more) * Math.sin(Math.PI * k)); g.beginPath(); g.arc(x, Y(y - .068) - k * Y(.1 + .06 * more), r, 0, TAU); g.fill();
    }
  }

  function light(s, P, night, dusk, lamp) {
    const low = P[1], open = 1 - state.curtain.k, pc = state.pc.k, all = () => g.fillRect(-9, -9, W + 18, H + 18);
    const pool = (x, y, r, color, a) => {if (a < .01) return; const q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), X(r)); q.addColorStop(0, css(color, a)); q.addColorStop(.45, css(color, a * .42)); q.addColorStop(1, css(color, 0)); g.fillStyle = q; all()};
    g.save();
    g.globalCompositeOperation = 'multiply';
    let q = g.createRadialGradient(X(.64), Y(.36), X(.2), X(.6), Y(.46), X(1.02));
    q.addColorStop(0, '#ffffff'); q.addColorStop(.45, css(mix([232, 220, 238], [196, 184, 226], night))); q.addColorStop(1, css(mix([140, 112, 158], [84, 72, 138], night)));
    g.fillStyle = q; all();
    g.globalCompositeOperation = 'screen';
    const sun = mix(low, [255, 246, 226], .35), a = (.3 * (1 - night) + .16 * dusk + .1 * night) * open;
    pool(.64, .3, .5, sun, a * .3);
    for (const [x, w] of [[.375, .25], [.66, .25]]) {
      q = g.createLinearGradient(X(x + .2), Y(.12), X(x - .2), Y(.95)); q.addColorStop(0, css(sun, 0)); q.addColorStop(.3, css(sun, a * .12)); q.addColorStop(.58, css(sun, a * .62)); q.addColorStop(1, css(sun, 0));
      g.fillStyle = q; g.beginPath(); pts([[x, .11], [x + w, .11], [x + w - .3, .97], [x - .42, .97]])(); g.fill();
    }
    pool(.27, .25, .5, [255, 170, 88], .4 * lamp); pool(.3, .22, .16, [255, 226, 170], .5 * lamp);
    pool(.76, .53, .42, [120, 130, 255], .3 * pc * (.25 + .75 * night)); pool(.906, .77, .16, [255, 120, 190], .18 * pc * (.3 + .7 * night));
    // 光の中のほこり
    for (let i = 0; i < 26; i++) {
      const k = (rnd(i + 11) + s * .008 * (.5 + rnd(i + 31))) % 1, x = .12 + .7 * rnd(i + 51) + Math.sin(s * .2 + i) * .02, tw = .5 + .5 * Math.sin(s * .8 + i * 2.3);
      g.fillStyle = css(mix(sun, [255, 214, 160], lamp * .6), (.12 + .5 * Math.max(a, .3 * lamp)) * tw); g.beginPath(); g.arc(X(x), Y(.85 - .65 * k), .5 + rnd(i + 71) * .8, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'soft-light';
    g.fillStyle = css(mix(mix([255, 238, 214], [255, 138, 104], dusk), [66, 84, 214], night), .16 + .12 * dusk + .14 * night * (1 - .4 * lamp)); all();
    g.restore();
  }

  function draw({t, s, real, P, w, h, night, asleep, music, outside}) {
    W = w; H = h; state.t = t;
    const low = P[1], dusk = smooth(16, 18, t) * (1 - smooth(18.6, 20, t)) + .7 * smooth(4.5, 6, t) * (1 - smooth(7, 9, t));
    const auto = asleep ? 0 : t > 12 ? smooth(16.8, 18.6, t) * (1 - smooth(23.1, 23.9, t)) : 0;
    if (state.auto !== auto > .5) {state.auto = auto > .5; state.lamp.want = null}
    ease(state.lamp, state.lamp.want ?? auto); ease(state.pc, asleep ? 0 : state.pc.want); ease(state.curtain, state.curtain.want);
    state.real = real; state.joy += ((!asleep && real - state.hum < 4 ? 1 : 0) - state.joy) * .08;
    if (asleep) state.notes = [];
    else if (music && state.pc.want && real > state.next) {if (state.next) sing(real, 2); state.next = real + 13 + 6 * rnd(Math.floor(real))} state.doze.k += ((asleep ? 1 : 0) - state.doze.k) * .02;
    state.push *= .94; state.cam += (state.push - state.cam) * .12;
    cam = Math.sin(s * .16) * 1.6 + state.cam;
    const lamp = state.lamp.k;
    state.dark = night; state.rim = mix(mix(low, [255, 250, 240], .4), [150, 176, 255], night * state.pc.k);
    amb = mix([1, .985, .965], [1, .83, .78], clamp(dusk));
    amb = mix(amb, [.36, .36, .6], night);
    amb = amb.map(v => v * (1 - .2 * state.curtain.k * (1 - night)));
    amb = mix(amb, [1, .87, .74], lamp * .34 * Math.max(night, dusk * .4, state.curtain.k * .6));
    // 窓の外は湖畔と同じ景色。板よりゆっくり動く
    const k = WIN.w * 1.13; state.view = {x: X(WIN.x - WIN.w * .065) - cam * .8, y: Y(WIN.y + WIN.h * .9) - k * h * .67, k};
    g.save();
    layer(.5, () => {wall(s, night, lamp); floor(low, night); windowView(outside, s, night)});
    layer(1, () => {cat(s, real); curtains(s); garland(s, lamp)});
    layer(1.7, () => shelf(real));
    layer(2.2, () => {lampShade(lamp); desk(s, real, P, night)});
    layer(3.2, () => chair(s, real));
    layer(5, () => table(s, real, night, lamp));
    light(s, P, night, clamp(dusk), lamp);
    g.restore();
  }

  let count = 0;
  const sing = (real, n) => {for (let i = 0; i < n && state.notes.length < 16; i++) state.notes.push({t: real + i * .42, id: count++})};
  const inside = (x, y, a, b, c, d) => x > a && x < c && y > b && y < d;
  // さわった場所の仕掛けを動かす。窓の外なら景色側の座標を返す
  function touch(px, py, real) {
    const x = px / W, y = py / H;
    if (inside(x, y, .19, .81, .36, .94)) {state.cup = real; sound.chime(.1)}
    else if (inside(x, y, .55, .49, .73, .72)) {state.hum = real; sing(real, 6); sound.hum()}
    else if (inside(x, y, .52, .72, .76, .93)) {state.spin = real; sound.knock()}
    else if (inside(x, y, .625, .43, .875, .62) || inside(x, y, .85, .69, .97, .84)) {state.pc.want = 1 - state.pc.want; sound.knock()}
    else if (state.curtain.k < .6 && inside(x, y, .43, .41, .57, .53)) {state.cat = real; sound.chime(.07)}
    else if (inside(x, y, .235, 0, .365, .235) || y < .06) {state.lamp.want = state.lamp.k > .5 ? 0 : 1; sound.knock()}
    else if (inside(x, y, .01, .25, .265, .82)) {
      const row = ROWS.findIndex(r => y < r + ROW + .014), near = books.map((b, i) => [b.row === row ? Math.abs(b.x + b.w / 2 - x) : 9, i]).sort((a, b) => a[0] - b[0])[0];
      if (near) {state.book = {i: near[1], t: real}; sound.knock()}
    } else {
      const w = .075 + .243 * state.curtain.k;
      if (y < .58 && ((x > .32 && x < .325 + w) || (x > .955 - w && x < .97))) {state.curtain.want = 1 - state.curtain.want; sound.knock()}
      else if (inside(x, y, WIN.x, WIN.y, WIN.x + WIN.w, WIN.y + WIN.h)) return {x: (px - state.view.x) / state.view.k, y: (py - state.view.y) / state.view.k};
    }
    return null;
  }
  const push = d => {state.push = clamp(state.push + d * .25, -4, 4)};
  return {draw, touch, push};
}
