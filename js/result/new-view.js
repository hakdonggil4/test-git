import { PROFILES } from '../data/profiles.js';
import { S } from '../game/scoring.js';
import { $, $$ } from '../util.js';
import { reveal } from './parts.js';

const axes = [
  ['position', 'N', 'B', '네트', '후방'],
  ['style', 'D', 'C', '정석', '변칙'],
  ['strategy', 'A', 'R', '공격', '운영'],
  ['response', 'S', 'Q', '안정', '순발'],
];
const matches = {
  NDAS:['BCRS','BCAS','BDAS'], NDAQ:['BDRS','NDRS','NCAQ'], NDRS:['BCAQ','BCRS','BDRS'], NDRQ:['BCAS','NCAS','NCRQ'],
  NCAS:['BDRQ','NDAQ','BCAS'], NCAQ:['BCRQ','BDRS','NDAQ'], NCRS:['BDAS','BCAQ','BCRS'], NCRQ:['BDAQ','NDAS','NDRQ'],
  BDAS:['NCRS','BDRQ','NDAS'], BDAQ:['NCRQ','NCRS','BCAQ'], BDRS:['NDAQ','NCRQ','NDRS'], BDRQ:['NCAS','BCRQ','BDRS'],
  BCAS:['NDRQ','NDRQ','NCAS'], BCAQ:['NDRS','NDAS','BDAQ'], BCRS:['NDAS','NCAQ','NCRS'], BCRQ:['NCAQ','BDAS','NCRQ'],
};
const find = code => PROFILES.find(p => p.code === code);
const chosen = {};
export function showResult() {
  const sums = axes.map(([key]) => S.traits[key].reduce((a, b) => a + b, 0));
  const code = axes.map(([key,a,b],i) => sums[i] > 0 ? a : sums[i] < 0 ? b : (chosen[key] || a)).join('');
  const p = find(code), rs = $('#result');
  rs.innerHTML = `<div class="card glass hero rv"><div class="t">내 피클볼 유형</div><div class="code">${code}</div><div class="nick">${p.nick} <span class="sep">-</span> <span class="an">${p.animal}</span></div><p class="beast-say">${p.role} · ${p.desc}</p><p>경기 선택으로 추정한 성향이에요. 실력이나 실제 반응 속도를 측정한 결과는 아니에요.</p></div>
  <div class="card glass rv"><h4>플레이 성향</h4>${axes.map(([key,a,b,an,bn],i) => {const values=S.traits[key], pct=values.length ? Math.round((sums[i]/values.length+1)*50) : 50;return `<p>${a} ${an} ${pct}% · ${b} ${bn} ${100-pct}%</p>${sums[i]===0?`<p>균형형이에요. 비교할 유형을 선택해요: <button class="ghost" data-axis="${key}" data-letter="${a}">${a}</button> <button class="ghost" data-axis="${key}" data-letter="${b}">${b}</button></p>`:''}`}).join('')}</div>
  <div class="card glass rv"><h4>함께하는 플레이어</h4>${matches[code].map((c,i)=>{const mate=find(c);return `<p>${['찰떡 파트너','피할 상대','궁합이 나쁜 파트너'][i]}<br><b>${mate.animal} · ${mate.nick} (${c})</b></p>`}).join('')}<p>상성은 재미로 참고해 주세요.</p></div>
  <div class="card glass rv"><h4>패들 후보</h4><p>Babolat Wizard Evo — 안정적인 컨트롤을 위한 후보예요.</p><p><a href="https://equipment.usapickleball.org/paddle-list/entry/12763/" target="_blank" rel="noopener">USA Pickleball 승인 정보 보기</a></p><p>유형별 추천은 추가 검토 중이에요.</p></div>`;
  rs.hidden=false; rs.scrollTop=0; $('#actions').hidden=false; $('#save').hidden=true;
  $$('#result [data-axis]').forEach(b=>b.onclick=()=>{chosen[b.dataset.axis]=b.dataset.letter;showResult()});
  reveal(rs);
}
