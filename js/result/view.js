import { ANIMAL } from '../data/animals.js';
import { IMG, TYPES } from '../data/types.js';
import { S } from '../game/scoring.js';
import { AXES, axesFromScores } from '../game/personality.js';
import { courtMap, reveal } from './parts.js';
import { $, $$, easeOut } from '../util.js';

export const AX = AXES;
const MEAN = {
  N: '네트',
  B: '후방',
  D: '정석',
  C: '창의',
  A: '공격',
  R: '랠리',
  S: '안정',
  Q: '순발',
};
const codeOf = (l) => l.nb + l.dc + l.ar + l.sq;
export const showCode = (c) => c;
export function computeAxes() {
  return axesFromScores(S.score);
}

const PARTNER = {
  NDAS: 'BCRS', NDAQ: 'BDRS', NDRS: 'BCAQ', NDRQ: 'BCAS', NCAS: 'BDRQ', NCAQ: 'BCRQ', NCRS: 'BDAS', NCRQ: 'BDAQ',
  BDAS: 'NCRS', BDAQ: 'NCRQ', BDRS: 'NDAQ', BDRQ: 'NCAS', BCAS: 'NDRQ', BCAQ: 'NDRS', BCRS: 'NDAS', BCRQ: 'NCAQ',
};
const ENEMY = {
  NDAS: 'BCAS', NDAQ: 'NDRS', NDRS: 'BCRS', NDRQ: 'NCAS', NCAS: 'NDAQ', NCAQ: 'BDRS', NCRS: 'BCAQ', NCRQ: 'NDAS',
  BDAS: 'BDRQ', BDAQ: 'NCRS', BDRS: 'NCRQ', BDRQ: 'BCRQ', BCAS: 'NDRQ', BCAQ: 'NDAS', BCRS: 'NCAQ', BCRQ: 'BDAS',
};

const HEX_AX = ['파워', '팝', '스핀', '컨트롤', '관용성', '손 빠르기'];
function ideal(code) {
  const [nb, dc, ar, sq] = code,
    N = nb === 'N',
    C = dc === 'C',
    A = ar === 'A',
    Q = sq === 'Q';
  return [
    A ? 8 : 3,
    A ? 7 : 3,
    C ? 8 : 5,
    Q ? 6 : 8,
    N ? 7 : 8,
    Q ? 9 : N ? 6 : 4,
  ];
}
function radar(
  vals,
  labels,
  { size = 170, ideal: idl, max = 10, color = 'var(--series)', show = true, delay = 0.2 } = {},
) {
  const n = vals.length,
    R = size * 0.36,
    padX = 62,
    padY = 22,
    W = size + padX * 2,
    H = size + padY * 2,
    cx = W / 2,
    cy = H / 2;
  const pt = (i, v) => {
    const a = ((-90 + (i * 360) / n) * Math.PI) / 180;
    return [cx + ((R * v) / max) * Math.cos(a), cy + ((R * v) / max) * Math.sin(a)];
  };
  const poly = (vs) =>
    vs
      .map((v, i) =>
        pt(i, v)
          .map((x) => x.toFixed(1))
          .join(','),
      )
      .join(' ');
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${labels.map((l, i) => `${l} ${vals[i]}`).join(', ')}">`;
  for (const g of [0.2, 0.4, 0.6, 0.8, 1])
    s += `<polygon points="${poly(Array(n).fill(max * g))}" fill="none" stroke="rgba(255,255,255,${g === 1 ? 0.24 : 0.1})"/>`;
  for (let i = 0; i < n; i++) {
    const [x, y] = pt(i, max);
    s += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.1)"/>`;
  }
  s += `<g class="shape" style="animation-delay:${delay}s"><polygon points="${poly(vals)}" fill="${color}" fill-opacity=".25" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`;
  vals.forEach((v, i) => {
    const [x, y] = pt(i, v);
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${color}" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>`;
  });
  s += '</g>';
  if (idl)
    s += `<polygon points="${poly(idl)}" fill="none" stroke="var(--ideal)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  if (show)
    labels.forEach((l, i) => {
      const a = ((-90 + (i * 360) / n) * Math.PI) / 180,
        x = cx + (R + 10) * Math.cos(a),
        y = cy + (R + 10) * Math.sin(a);
      const anchor = Math.abs(Math.cos(a)) < 0.2 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
      s += `<text x="${x.toFixed(1)}" y="${(y + (Math.sin(a) < -0.9 ? -2 : Math.sin(a) > 0.9 ? 10 : 4)).toFixed(1)}" text-anchor="${anchor}" font-size="12" fill="rgba(255,255,255,.72)">${l} <tspan fill="#fff" font-weight="800" font-size="13">${vals[i]}</tspan></text>`;
    });
  return s + '</svg>';
}
const TAG = { N: '네트주도', B: '후방운영', A: '공격마무리', R: '랠리설계' };
const tags = (k) =>
  `<div class="tags">${[k[0], k[2]].map((c) => `<span><i>#</i>${TAG[c]}</span>`).join('')}</div>`;
const spec = (p) => `${p.shape}${p.mm ? ` · ${p.mm}mm` : ''} · 약 ${Math.round(p.w * 28.35)}g`;
const img = (p) =>
  `<img src="${IMG}${p.img}" alt="${p.n}" loading="lazy" onerror="this.style.visibility='hidden'">`;

function countUp(e, to, ms = 1000) {
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    e.textContent = Math.round(to * easeOut(k)) + '%';
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export let RESULT;
export function showResult(preview) {
  const { L, P } = preview || computeAxes();
  const key = codeOf(L),
    code = showCode(key),
    t = TYPES[key],
    id = ideal(key);
  const [p1, p2] = t.p;
  const partKey = PARTNER[key],
    part = TYPES[partKey],
    enKey = ENEMY[key],
    enemy = TYPES[enKey];
  const pctOf = (letter) => {
    const ax = AX.find((a) => a.a === letter || a.b === letter);
    return L[ax.k] === letter ? P[ax.k] : 100 - P[ax.k];
  };
  RESULT = {
    code,
    t,
    p1,
    L,
    P,
    an: ANIMAL[key],
    pic: Object.assign(new Image(), { src: `assets/animals/${key}.png` }),
  };
  const intro = (k) => `${ANIMAL[k][0]}은 ${ANIMAL[k][1]}`;
  const partnerLine = [
    intro(partKey),
    '내가 비운 공간과 역할을 채워 주고, 내 장점이 더 잘 드러나는 리듬을 함께 만들어요.',
  ].join(' ');
  const enemyLine = [intro(enKey), `${enemy.nick}의 강점이 내 주된 선택을 흔들기 쉬운 상성이에요.`].join(' ');
  const rs = $('#result');
  rs.innerHTML = `
    <div class="card glass hero rv">
      <div class="ani"><img src="assets/animals/${key}.png" alt="${ANIMAL[key][0]}"></div>
      <div class="t">내 피클볼 유형</div>
      <div class="code" aria-label="${code}">${[...code].map((ch, i) => `<span class="${ch === '-' ? 'dash' : ''}" style="animation-delay:${(0.15 + i * 0.12).toFixed(2)}s">${ch}</span>`).join('')}</div>
      <div class="nick">${t.nick}<span class="sep">-</span><span class="an">${ANIMAL[key][0]}</span></div>
      ${tags(key)}
      <p class="beast-say">${ANIMAL[key][1]}</p>
      <div class="duo" role="img" aria-label="${AX.map((ax) => `${ax.a} ${pctOf(ax.a)}% · ${ax.b} ${pctOf(ax.b)}%`).join(', ')}">${AX.map(
        (ax, i) => {
          const w = L[ax.k],
            half = (s, cls) =>
              `<div class="half ${cls}"><i class="${w === s ? 'on' : ''}" data-w="${pctOf(s)}" style="transition-delay:${(0.5 + i * 0.08).toFixed(2)}s"><em>${pctOf(s)}%</em></i></div>`;
          return `<div class="row"><span class="ltr ${w === ax.a ? 'on' : ''}"><b>${ax.a}</b><small>${MEAN[ax.a]}</small></span>${half(ax.a, 'l')}${half(ax.b, 'r')}<span class="ltr ${w === ax.b ? 'on' : ''}"><b>${ax.b}</b><small>${MEAN[ax.b]}</small></span></div>`;
        },
      ).join('')}</div>
      <p class="axis-note">D/C는 비슷한 상황에서의 타구 변화, S/Q는 발리와 바운드 후 선택을 뜻해요. 실제 반응 속도는 측정하지 않아요.</p>
    </div>
    <div class="card glass rv">
      <h4>플레이 성향</h4>
      <div class="pros"><b>장점</b><ul>${t.good.map((x) => `<li>${x}</li>`).join('')}</ul></div>
      <div class="pros bad"><b>단점</b><ul>${t.bad.map((x) => `<li>${x}</li>`).join('')}</ul></div>
    </div>
    <div class="card glass rv">
      <h4>내게 맞는 패들</h4>
      <div class="paddle"><div class="info">${img(p1)}<div><div class="name">${p1.n}</div><div class="spec">${spec(p1)}</div><p class="why">${p1.why}</p></div></div>${radar(p1.st, HEX_AX, { ideal: id, delay: 0.5 })}</div>
      <div class="hexlegend"><span><i></i>패들</span><span><i class="d"></i>내 유형 처방</span></div>
      <details><summary>후보 — ${p2.n}</summary>
        <div class="paddle" style="margin-top:8px"><div class="info">${img(p2)}<div><div class="name">${p2.n}</div><div class="spec">${spec(p2)}</div><p class="why">${p2.why}</p></div></div>${radar(p2.st, HEX_AX, { ideal: id, delay: 0 })}</div></details>
    </div>
    <div class="card glass rv">
      <h4><svg class="mk" viewBox="0 0 20 20" aria-hidden="true"><mask id="mkO"><circle cx="10" cy="10" r="10" fill="#fff"/><path d="M5.5 10.3l3 3 6-6.4" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></mask><circle cx="10" cy="10" r="10" fill="#c6ff1a" mask="url(#mkO)"/></svg>찰떡 파트너</h4>
      <div class="mate"><img src="assets/animals/${partKey}.png" alt="${ANIMAL[partKey][0]}"><div><div class="mcode">${showCode(partKey)}</div><div class="nick">${part.nick}<span class="sep">-</span><span class="an">${ANIMAL[partKey][0]}</span></div>${tags(partKey)}</div></div>
      <p class="quote">${partnerLine}</p>

    </div>
    <div class="card glass rv">
      <h4><svg class="mk" viewBox="0 0 20 20" aria-hidden="true"><mask id="mkX"><circle cx="10" cy="10" r="10" fill="#fff"/><path d="M6.6 6.6l6.8 6.8m0-6.8l-6.8 6.8" stroke="#000" stroke-width="2.2" stroke-linecap="round"/></mask><circle cx="10" cy="10" r="10" fill="#ff4d4f" mask="url(#mkX)"/></svg>피할 상대</h4>
      <div class="mate"><img src="assets/animals/${enKey}.png" alt="${ANIMAL[enKey][0]}"><div><div class="mcode">${showCode(enKey)}</div><div class="nick">${enemy.nick}<span class="sep">-</span><span class="an">${ANIMAL[enKey][0]}</span></div>${tags(enKey)}</div></div>
      <p class="quote">${enemyLine}</p>
    </div>
    <div class="card glass rv"><h4>내 타구 지도</h4><div class="map">${courtMap()}</div></div>`;
  rs.hidden = false;
  rs.scrollTop = 0;
  $('#actions').hidden = false;
  dispatchEvent(new Event('pbti:result-ready'));
  reveal(rs);
  setTimeout(() => {
    $$('.duo i', rs).forEach((f) => {
      f.style.width = f.dataset.w + '%';
    });
    $$('[data-count]', rs).forEach((e, i) => setTimeout(() => countUp(e, +e.dataset.count), 500 + i * 80));
  }, 60);
}
