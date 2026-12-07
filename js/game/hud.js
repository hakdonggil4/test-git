import { COLOR, INI, NAME, PL, midEl, zoneEl } from './court.js';
import { DEC } from './scenario.js';
import { $, $$, REDUCE, app, buzz, wait } from '../util.js';

export const turnEl = $('#turn'),
  hint = $('#hint'),
  shots = $('#shots'),
  powsEl = $('#pows'),
  toastEl = $('#toast');
export function setHint(t, warn) {
  hint.hidden = !t;
  hint.textContent = t || '';
  hint.classList.remove('warn');
  if (warn) {
    void hint.offsetWidth;
    hint.classList.add('warn');
  }
}
export function hideBottom() {
  zoneEl.style.display = midEl.style.display = 'none';
  shots.hidden = true;
  setHint('');
  shots.classList.remove('off');
}
let toastId = 0;
export async function toast(main, sub, ms = 1000, tone = '') {
  const id = ++toastId;
  toastEl.className = tone;
  toastEl.innerHTML = `<div class="pill glass"><b>${main}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  toastEl.hidden = false;
  await wait(ms);
  if (id !== toastId) return;
  toastEl.classList.add('out');
  await wait(260);
  if (id === toastId) toastEl.hidden = true;
}

export const qbig = $('#qbig'),
  qcard = $('#qcard'),
  subEl = $('#sub');
export function showQ(i, title, mp) {
  const n = `<b>Q${i + 1}</b><small>/${DEC.length}</small>`;
  qbig.className = mp ? 'mp' : '';
  qbig.innerHTML = `<div class="qn">${n}</div><div class="qt">${title}</div>`;
  qbig.hidden = false;
  qcard.className = mp ? 'mp' : '';
  qcard.innerHTML = `<span class="qn">${n}</span><span>${title}</span>`;
  qcard.hidden = true;
  subEl.hidden = true;
  app.classList.add('cine');
  buzz(15);
}
export async function dockQ() {
  qbig.classList.add('out');
  app.classList.remove('cine');
  await wait(280);
  qbig.hidden = true;
  qcard.hidden = false;
}

function showSub(key, text) {
  subEl.innerHTML = `<i style="background:${COLOR[key]}"></i><b>${NAME[key]}</b><span>${text}</span>`;
  subEl.hidden = false;
  subEl.style.animation = 'none';
  void subEl.offsetWidth;
  subEl.style.animation = '';
}
export const shotName = (n) => (n === 1 ? '서브' : n === 2 ? '리턴' : `${n}구째`);

export function setTurn(key, { no = '', title = '', chips = [], mp = false } = {}) {
  turnEl.hidden = false;
  turnEl.dataset.who = key;
  turnEl.classList.toggle('mini', !chips.length);
  turnEl.classList.toggle('mp', mp);
  $('.av span', turnEl).textContent = INI[key];
  $('.who', turnEl).textContent = key === 'me' ? '내 차례' : `${NAME[key]} 차례`;
  $('.no', turnEl).textContent = no;
  $('h3', turnEl).textContent = title;
  $('.chips', turnEl).innerHTML = chips.map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
  turnEl.classList.remove('swap');
  void turnEl.offsetWidth;
  turnEl.classList.add('swap');
  for (const p of Object.values(PL)) p.g.classList.toggle('on', p.key === key);
  if (title && !chips.length) showSub(key, title);
}
export function addHit(p, rally) {
  rally.hits++;
  const h = $('.hits', turnEl);
  h.insertAdjacentHTML('beforeend', `<i style="background:${COLOR[p.key]}"></i>`);
  while (h.children.length > 12) h.firstElementChild.remove();
}
function roll(e, v) {
  const old = e.dataset.v;
  e.dataset.v = String(v);
  if (old === undefined || old === String(v) || REDUCE) {
    e.textContent = v;
    return;
  }
  e.innerHTML = `<span class="o">${old}</span><span class="n">${v}</span>`;
}
export function setScore(call, serve) {
  const [a, b, sv] = call,
    us = serve === 'me' ? a : b,
    them = serve === 'me' ? b : a;
  roll($('#scUs'), us);
  roll($('#scThem'), them);
  $('.team.us').classList.toggle('serving', serve === 'me');
  $('.team.them').classList.toggle('serving', serve !== 'me');
  $('#callTxt').textContent = `콜 ${call.join('-')}`;
  $('#srvTxt').textContent = `${serve === 'me' ? '우리' : '상대'} 서브 · ${sv}번 서버`;
}
export function setProg(i) {
  $$('#prog i').forEach((e, j) => {
    e.classList.toggle('done', j < i);
    e.classList.toggle('cur', j === i);
  });
}
