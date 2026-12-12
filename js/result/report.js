import { S } from '../game/scoring.js';
import { courtMap, frac, reveal } from './parts.js';
import { showResult } from './view.js';
import { $, app, hud, sleep } from '../util.js';

export function showReport() {
  hud.hidden = true;
  const rp = $('#report'),
    w = S.rallies.filter((r) => r.won).length;
  const hard = S.shots.filter((s) => s.startsWith('hard')).length,
    spin = S.shots.filter((s) => s.endsWith('spin')).length;
  const fwdN = S.moves.filter((m) => m.z < 2.6).length,
    ctr = S.hands.filter((h) => h === 'backhand').length;
  rp.innerHTML = `
    <h2>경기 리포트</h2>
    <div class="card glass rv"><h4>${S.rallies.length}랠리 — ${w}승 ${S.rallies.length - w}패</h4>
      <div class="rallies">${S.rallies.map((r, i) => `<span class="${r.won ? 'w' : 'l'}" style="--i:${i}">R${i + 1} ${r.name} ${r.won ? '득' : '실'}</span>`).join('')}</div></div>
    <div class="card glass rv"><h4>내 타구 지도</h4><div class="map">${courtMap()}</div>
      <div class="legend"><span><i style="background:#c6ff1a"></i>보낸 곳</span><span><i style="background:#fff"></i>이동한 곳</span></div></div>
    <div class="card glass rv"><h4>기록</h4><div class="stats4">
      <div><small>중 · 강으로 친 비율</small><b>${frac(hard, S.shots.length)}</b></div>
      <div><small>커트 쓴 비율</small><b>${frac(spin, S.shots.length)}</b></div>
      <div><small>네트 전진</small><b>${frac(fwdN, S.moves.length)}</b></div>
      <div><small>빠른 공 대응</small><b>${S.hands.length}번 중 ${ctr}번 백핸드</b></div></div></div>
    <button class="primary breathe" id="toResult" style="flex:none">결과 보기</button>`;
  rp.hidden = false;
  rp.scrollTop = 0;
  reveal(rp);
  $('#toResult').onclick = async () => {
    const an = document.createElement('div');
    an.className = 'analyzing';
    an.innerHTML = '<div class="spinner"></div><span>결과를 정리하고 있어요</span>';
    app.append(an);
    await sleep(1200);
    an.remove();
    rp.hidden = true;
    showResult();
  };
}
