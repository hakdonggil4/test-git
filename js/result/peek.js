import { ANIMAL } from '../data/animals.js';
import { TYPES } from '../data/types.js';
import { clearPhase } from '../game/play.js';
import { showCode, showResult } from './view.js';
import { $ } from '../util.js';

const peek = $('#peek');
$('.grid', peek).innerHTML = Object.entries(TYPES)
  .map(
    ([c, t]) =>
      `<button type="button" data-code="${c}"><img src="assets/animals/${c}.png" alt="" loading="lazy"><b>${showCode(c)}</b><small>${t.nick}</small><small class="an">${ANIMAL[c][0]}</small></button>`,
  )
  .join('');
$('.grid', peek).onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const c = b.dataset.code;
  peek.close();
  clearPhase();
  for (const s of ['#start', '#hud', '#analysis']) $(s).hidden = true;
  showResult({
    L: { nb: c[0], dc: c[1], ar: c[2], sq: c[3] },
    P: { nb: 70, dc: 70, ar: 70, sq: 70 },
  });
};
$('.x', peek).onclick = () => peek.close();
const togglePeek = () => (peek.open ? peek.close() : peek.showModal());
$('#peekBtn').onclick = togglePeek;
addEventListener('keydown', (e) => {
  if (e.key !== 'F9') return;
  e.preventDefault();
  togglePeek();
});
