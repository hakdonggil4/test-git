import { $, $$, DEBUG, REDUCE, app, easeInOut, hud, speed, spring, tween, tweens } from '../util.js';

export const W2 = 3.05,
  L2 = 6.705,
  KL = 2.134;
export const MID = (KL + L2) / 2;
export const HK = 0.45;
export const svg = $('#court'),
  NS = 'http://www.w3.org/2000/svg';
export const mk = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.append(e);
  return e;
};
svg.innerHTML = `
<defs>
  <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3478f6"/><stop offset=".5" stop-color="#2a63d8"/><stop offset="1" stop-color="#3478f6"/></linearGradient>
  <radialGradient id="gB" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fbffd4"/><stop offset=".55" stop-color="#e0f71e"/><stop offset="1" stop-color="#9db300"/></radialGradient>
  <linearGradient id="gS" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
  <pattern id="gN" width=".07" height=".07" patternUnits="userSpaceOnUse"><path d="M0 0H.07M0 0V.07" stroke="rgba(255,255,255,.32)" stroke-width=".008"/></pattern>
</defs>
<rect class="apron" x="-4.5" y="-8.9" width="9" height="17.8"/>
<rect x="${-W2}" y="${-L2}" width="${2 * W2}" height="${2 * L2}" fill="url(#gC)"/>
<rect class="kitchen" x="${-W2}" y="${-KL}" width="${2 * W2}" height="${2 * KL}"/>
<path class="lines" d="M${-W2} ${-L2}H${W2}V${L2}H${-W2}Z M${-W2} ${-KL}H${W2} M${-W2} ${KL}H${W2} M0 ${KL}V${L2} M0 ${-KL}V${-L2}"/>
<rect id="zone" style="display:none"/>
<g id="zoneMid" style="display:none"><line x1="${-W2}" y1="${MID}" x2="${W2}" y2="${MID}"/><text x="${-W2 + 0.3}" y="${(KL + MID) / 2}">앞</text><text x="${-W2 + 0.3}" y="${(MID + L2) / 2}">뒤</text></g>
<g id="zoneOpp" style="display:none"><line x1="${-W2}" y1="-4.5" x2="${W2}" y2="-4.5"/><text x="${-W2 + 0.3}" y="${-KL / 2}">키친</text><text x="${-W2 + 0.3}" y="${-(KL + 4.5) / 2}">앞</text><text x="${-W2 + 0.3}" y="${-(4.5 + L2) / 2}">뒤</text></g>
<g id="marks"></g>
<rect class="netsh" x="-3.35" y="0" width="6.7" height=".12"/>
<path class="netbg" d="M-3.35 0V-.411Q0 -.367 3.35 -.411V0Z"/><path class="mesh" d="M-3.35 0V-.411Q0 -.367 3.35 -.411V0Z"/>
<path class="tape" d="M-3.35 -.411Q0 -.367 3.35 -.411"/>
<line class="pole" x1="-3.35" y1="0" x2="-3.35" y2="-.43"/><line class="pole" x1="3.35" y1="0" x2="3.35" y2="-.43"/>
<path id="traj" style="display:none"/>
<g id="aimMark" style="display:none"><g class="s"><circle class="r1" r=".3"/><circle class="r2" r=".08"/></g></g>
<g id="pls"></g>
<g id="fx"></g>
<line id="hline" stroke="rgba(255,255,255,.6)" stroke-width=".025" stroke-dasharray=".06 .05" style="display:none"/>
<ellipse id="bsh" rx=".1" ry=".055" fill="#000" style="display:none"/>
<g id="trail" fill="#e0f71e"></g>
<circle id="ball" r=".085" fill="url(#gB)" stroke="rgba(0,0,0,.3)" stroke-width=".012" style="display:none"/>`;
if (DEBUG) {
  const g = mk('g', { stroke: '#fff', 'stroke-width': 0.03, opacity: 0.7 }, $('#marks', svg));
  for (const [a, b, c, d] of [
    [-W2, -4.5, W2, -4.5],
    [-W2, 4.5, W2, 4.5],
    [-W2, 2.6, W2, 2.6],
    [-W2 + 0.5, -L2, -W2 + 0.5, 0],
    [W2 - 0.5, -L2, W2 - 0.5, 0],
    [-W2, -L2 + 0.5, W2, -L2 + 0.5],
  ])
    mk('line', { x1: a, y1: b, x2: c, y2: d }, g);
}

export const COLOR = { me: '#ff9f0a', mate: '#ff9f0a', a: '#9673ad', b: '#9673ad' };
export const NAME = { me: '나', mate: '파트너', a: '상대 A', b: '상대 B' };
export const INI = { me: '나', mate: '파', a: 'A', b: 'B' };
const LOOK = {
  me: ['#f2c9a0', '#2b1d14'],
  mate: ['#f2c9a0', '#8a5a2b'],
  a: ['#f2c9a0', '#7a4a22'],
  b: ['#f2c9a0', '#d1a85a'],
};
let HAND = 1;
export const PS = 1.25;
export const PL = {};
for (const key of ['a', 'b', 'mate', 'me']) {
  const g = mk('g', { class: 'pl' }, $('#pls', svg));
  PL[key] = { key, team: key === 'a' || key === 'b' ? 'them' : 'us', x: 0, z: 0, ang: 0, g };
}
export const padX = (p) => 0.34 * PS * (p.team === 'them' ? -1 : p.key === 'me' ? HAND : 1);
export const sgn = (p) => (p.key === 'me' ? HAND : 1);
const fwd = (p) => (p.team === 'us' ? -1 : 1);
function dress(p) {
  const c = COLOR[p.key],
    [skin, hair] = LOOK[p.key],
    s = Math.sign(padX(p));

  p.sx = s * 0.14;
  p.sy = -0.5;

  const fx = padX(p) / PS - p.sx,
    fy = fwd(p) * 0.14 - (0.85 * HK) / PS - p.sy,
    L = Math.hypot(fx, fy),
    th = (Math.atan2(fy, fx) * 180) / Math.PI;
  const leg = (x) =>
    `<g class="lg"><rect x="${x - 0.04}" y="-.26" width=".08" height=".25" rx=".04" fill="${skin}"/><ellipse cx="${x}" cy="-.025" rx=".064" ry=".037" fill="#f5f5f7" stroke="rgba(0,0,0,.28)" stroke-width=".01"/></g>`;
  const head =
    p.team === 'us'
      ? `<circle cx="-.128" cy="-.67" r=".03" fill="${skin}"/><circle cx=".128" cy="-.67" r=".03" fill="${skin}"/><circle cy="-.69" r=".13" fill="${hair}"/>`
      : `<circle cy="-.68" r=".13" fill="${skin}"/><path d="M-.132 -.685A.132 .132 0 0 1 .132 -.685C.07 -.75 -.07 -.75 -.132 -.685Z" fill="${hair}"/>
       <ellipse cx="-.046" cy="-.655" rx=".016" ry=".022" fill="#1d1d1f"/><ellipse cx=".046" cy="-.655" rx=".016" ry=".022" fill="#1d1d1f"/>
       <circle cx="-.08" cy="-.625" r=".02" fill="#ff7a8a" opacity=".35"/><circle cx=".08" cy="-.625" r=".02" fill="#ff7a8a" opacity=".35"/>
       <path d="M-.03 -.612Q0 -.594 .03 -.612" fill="none" stroke="#1d1d1f" stroke-width=".013" stroke-linecap="round"/>`;
  const collar = p.team === 'us' ? 'M-.06 -.552Q0 -.535 .06 -.552' : 'M-.05 -.556L0 -.512L.05 -.556';
  p.g.innerHTML = `<ellipse class="halo" rx=".46" ry=".2" stroke="${c}"/><ellipse rx=".24" ry=".08" fill="rgba(0,0,0,.32)"/>
    ${leg(-0.055)}${leg(0.055)}
    <g class="bob">
      <rect x="-.13" y="-.34" width=".26" height=".12" rx=".045" fill="#2a2a2a"/>
      <rect x="${-s * 0.165 - 0.032}" y="-.535" width=".064" height=".22" rx=".032" fill="${skin}" transform="rotate(${s * 10} ${-s * 0.165} -.535)"/>
      <rect x="-.155" y="-.565" width=".31" height=".28" rx=".1" fill="${c}"/><rect x="-.155" y="-.565" width=".31" height=".28" rx=".1" fill="url(#gS)"/>
      <path d="${collar}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width=".018" stroke-linecap="round" stroke-linejoin="round"/>
      ${head}<rect x="-.134" y="-.752" width=".268" height=".04" rx=".02" fill="${c}"/>
      <g class="pad"><g transform="rotate(${th.toFixed(1)})">
        <rect x="0" y="-.032" width="${Math.max(0.03, L - 0.14).toFixed(3)}" height=".064" rx=".032" fill="${skin}"/>
        <rect x="${(L - 0.17).toFixed(3)}" y="-.022" width=".08" height=".044" rx=".015" fill="#e5e5ea"/>
        <rect x="${(L - 0.1).toFixed(3)}" y="-.085" width=".2" height=".17" rx=".075" fill="#1c1c1e" stroke="${c}" stroke-width=".022"/>
        <ellipse cx="${(L - 0.02).toFixed(3)}" cy="-.03" rx=".05" ry=".022" fill="rgba(255,255,255,.2)"/>
        <circle cx="${(L - 0.15).toFixed(3)}" r=".036" fill="${skin}"/></g></g>
    </g>
    <g class="cue"><path d="M-.085 -1.02H.085L0 -.92Z" fill="${c}" stroke="#fff" stroke-width=".016" stroke-linejoin="round"/></g>`;
  p.pad = $('.pad', p.g);
  p.lg = $$('.lg', p.g);
  p.bob = $('.bob', p.g);
  setAng(p, p.ang);
}
export const place = (p) =>
  p.g.setAttribute('transform', `translate(${p.x.toFixed(3)} ${p.z.toFixed(3)}) scale(${PS})`);
export function setAng(p, a) {
  p.ang = a;
  p.pad.setAttribute('transform', `translate(${p.sx.toFixed(3)} ${p.sy}) rotate(${a.toFixed(1)})`);
}
export const padPt = (p, y = 0.8) => ({ x: p.x + padX(p), y, z: p.z + fwd(p) * 0.14 * PS });
export const standFor = (p, pt) => [pt.x - padX(p), pt.z - fwd(p) * 0.14 * PS];
export const clampSide = (p, [x, z]) => [
  Math.max(-4.3, Math.min(4.3, x)),
  p.team === 'us' ? Math.max(0.35, Math.min(8.2, z)) : Math.min(-0.35, Math.max(-8.2, z)),
];
Object.values(PL).forEach((p) => {
  dress(p);
  place(p);
});
export function stride(p, ph) {
  const s = ph == null ? 0 : Math.sin(ph);
  p.lg[0].setAttribute('transform', `translate(0 ${(-0.06 * Math.max(0, s)).toFixed(3)})`);
  p.lg[1].setAttribute('transform', `translate(0 ${(-0.06 * Math.max(0, -s)).toFixed(3)})`);
  p.bob.setAttribute('transform', `translate(0 ${(-0.025 * Math.abs(s)).toFixed(3)})`);
}
export function walk(p, to, ms) {
  const x0 = p.x,
    z0 = p.z,
    d = Math.hypot(to[0] - x0, to[1] - z0);
  return tween(REDUCE ? 0 : ms, (k) => {
    const e = easeInOut(k);
    p.x = x0 + (to[0] - x0) * e;
    p.z = z0 + (to[1] - z0) * e;
    place(p);
    stride(p, k < 1 && d > 0.1 ? e * d * 6.5 : null);
  });
}

const backswing = (p) => {
  const a0 = p.ang,
    s = sgn(p);
  return tween(140, (k) => setAng(p, a0 + (60 * s - a0) * k));
};
export async function follow(p) {
  const a0 = p.ang,
    s = sgn(p);
  await tween(90, (k) => setAng(p, a0 + (-65 * s - a0) * k));
  tween(260, (k) => setAng(p, -65 * s * (1 - k)));
}
export const swing = async (p) => {
  await backswing(p);
  await follow(p);
};

const ballEl = $('#ball', svg),
  bsh = $('#bsh', svg),
  hline = $('#hline', svg);
export const B = { x: 0, y: 0.09, z: 0, held: null, post: null, vis: false };
const hist = [];
function drawBall() {
  ballEl.setAttribute('cx', B.x.toFixed(3));
  ballEl.setAttribute('cy', (B.z - B.y * HK).toFixed(3));
  ballEl.setAttribute('r', (0.085 * (1 + B.y * 0.14)).toFixed(3));
  bsh.setAttribute('cx', B.x.toFixed(3));
  bsh.setAttribute('cy', B.z.toFixed(3));
  bsh.style.opacity = (0.35 * (1 - Math.min(B.y / 3, 0.7))).toFixed(2);
  const tall = B.vis && B.y > 0.7;
  hline.style.display = tall ? '' : 'none';
  if (tall) {
    hline.setAttribute('x1', B.x.toFixed(3));
    hline.setAttribute('y1', B.z.toFixed(3));
    hline.setAttribute('x2', B.x.toFixed(3));
    hline.setAttribute('y2', (B.z - B.y * HK).toFixed(3));
  }
}
export function setBall(p) {
  B.x = p.x;
  B.y = p.y;
  B.z = p.z;
  drawBall();
  hist.push({ x: p.x, y: p.y, z: p.z, t: performance.now() });
  if (hist.length > 10) hist.shift();
}
export function showBall(v) {
  B.vis = v;
  ballEl.style.display = bsh.style.display = v ? '' : 'none';
  if (!v) hline.style.display = 'none';
  if (!v) {
    hist.length = 0;
    B.held = null;
    B.post = null;
  }
}
const trail = Array.from({ length: 7 }, () => mk('circle', { r: 0 }, $('#trail', svg)));
function drawTrail(now) {
  trail.forEach((c, i) => {
    const h = hist[hist.length - 2 - i];
    if (!B.vis || !h || now - h.t > 150) {
      c.setAttribute('r', 0);
      return;
    }
    c.setAttribute('cx', h.x.toFixed(3));
    c.setAttribute('cy', (h.z - h.y * HK).toFixed(3));
    c.setAttribute('r', (0.075 * (1 - i / 8)).toFixed(3));
    c.setAttribute('opacity', (0.4 * (1 - i / 7)).toFixed(2));
  });
}

export function arcPos(a, b, h, k, via) {
  const x = via ? (1 - k) ** 2 * a.x + 2 * (1 - k) * k * via.x + k * k * b.x : a.x + (b.x - a.x) * k;
  const z = via ? (1 - k) ** 2 * a.z + 2 * (1 - k) * k * via.z + k * k * b.z : a.z + (b.z - a.z) * k;
  return { x, y: a.y + (b.y - a.y) * k + 4 * h * k * (1 - k), z };
}

export const trajEl = $('#traj', svg),
  markEl = $('#aimMark', svg),
  zoneEl = $('#zone', svg),
  midEl = $('#zoneMid', svg),
  oppEl = $('#zoneOpp', svg);
export function showZone(kind) {
  const [x, y, width, height] =
    kind === 'serve'
      ? [-W2, -L2, W2, L2 - KL]
      : kind === 'move'
        ? [-W2, KL, 2 * W2, L2 - KL]
        : [-W2, -L2, 2 * W2, L2];
  for (const [k, v] of Object.entries({ x, y, width, height })) zoneEl.setAttribute(k, v);
  zoneEl.setAttribute('class', kind === 'move' ? 'move' : '');
  zoneEl.style.display = '';
  midEl.style.display = kind === 'move' ? '' : 'none';
  oppEl.style.display = kind === 'move' ? 'none' : '';
}
export function drawTraj(a, b, via) {
  const pt = (p) => `${p.x.toFixed(3)} ${(p.z - p.y * HK).toFixed(3)}`;
  trajEl.setAttribute(
    'd',
    via ? `M${pt(a)}Q${pt({ ...via, y: (a.y + b.y) / 2 })} ${pt(b)}` : `M${pt(a)}L${pt(b)}`,
  );
  trajEl.style.display = '';
}
export let markId = 0;
export function showMark(x, z, kind, pop = true) {
  markEl.style.display = '';
  markEl.setAttribute('class', kind);
  markEl.setAttribute('transform', `translate(${x.toFixed(3)} ${z.toFixed(3)})`);
  const s = $('.s', markEl),
    id = ++markId;
  if (pop)
    tween(380, (k) => {
      if (id === markId) s.setAttribute('transform', `scale(${(0.3 + 0.7 * spring(k)).toFixed(3)})`);
    });
  else s.setAttribute('transform', 'scale(1.12)');
}
export function hideAim() {
  markEl.style.display = 'none';
  trajEl.style.display = 'none';
  ++markId;
}

export const REG = { full: [-3.35, -7.7, 3.35, 7.05], move: [-3.6, -0.9, 3.6, 7.7] };
const vb = { x: -4.5, y: -8.9, w: 9, h: 17.8 };
const applyVB = () =>
  svg.setAttribute('viewBox', `${vb.x.toFixed(3)} ${vb.y.toFixed(3)} ${vb.w.toFixed(3)} ${vb.h.toFixed(3)}`);
function insets() {
  const r = app.getBoundingClientRect();
  let top = 14,
    bot = 14;
  if (!hud.hidden) {
    const t = $('#turn').hidden ? $('#board') : $('#turn');
    top = t.getBoundingClientRect().bottom - r.top + 10;
    const vis = [...$('#bottom').children].filter((e) => !e.hidden),
      base = vis.find((e) => e.id === 'shots') || vis[0];
    if (base) bot = r.bottom - base.getBoundingClientRect().top + 10;
  }
  return { W: r.width, H: r.height, top, bot };
}
function fitVB([x0, z0, x1, z1]) {
  const { W, H, top, bot } = insets(),
    fh = Math.max(160, H - top - bot),
    s = Math.min(W / (x1 - x0), fh / (z1 - z0));
  return { x: (x0 + x1) / 2 - W / 2 / s, y: (z0 + z1) / 2 - (top + fh / 2) / s, w: W / s, h: H / s };
}
let camReg = REG.full,
  camId = 0;
export function camTo(reg, ms = 650) {
  camReg = reg;
  const id = ++camId,
    t = fitVB(reg),
    f = { ...vb };
  return tween(REDUCE ? 0 : ms, (k) => {
    if (id !== camId) return;
    const e = easeInOut(k);
    for (const key of ['x', 'y', 'w', 'h']) vb[key] = f[key] + (t[key] - f[key]) * e;
    applyVB();
  });
}
export const aimReg = () => [-3.3, -7.75, Math.max(3.3, B.x + 0.6), 0.7];
addEventListener('resize', () => {
  Object.assign(vb, fitVB(camReg));
  applyVB();
});
Object.assign(vb, fitVB(REG.full));
applyVB();

export function project(x, y, z) {
  const p = new DOMPoint(x, z - y * HK).matrixTransform(svg.getScreenCTM()),
    r = svg.getBoundingClientRect();
  return [p.x - r.left, p.y - r.top];
}
function toCourt(cx, cy) {
  const p = new DOMPoint(cx, cy).matrixTransform(svg.getScreenCTM().inverse());
  return { x: p.x, z: p.y };
}
export function pick(e) {
  const p = toCourt(e.clientX, e.clientY),
    opp = [PL.a, PL.b];
  const i = opp.findIndex(
    (o) => Math.abs(p.x - o.x) < 0.3 * PS && p.z > o.z - 0.85 * PS && p.z < o.z + 0.12 * PS,
  );
  return i >= 0 ? { x: opp[i].x, z: opp[i].z, body: i } : { ...p, body: -1 };
}
export const oppPos = () => [
  [PL.a.x, PL.a.z],
  [PL.b.x, PL.b.z],
];

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  for (const tw of [...tweens]) {
    tw.t += dt * speed;
    const k = Math.min(1, tw.t / tw.ms);
    tw.fn(k);
    if (k >= 1) {
      tweens.delete(tw);
      tw.res();
    }
  }
  if (B.held) {
    const p = padPt(B.held, 0.85);
    B.x = p.x;
    B.y = p.y;
    B.z = p.z;
    drawBall();
  }
  drawTrail(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
