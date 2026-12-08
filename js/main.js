document.querySelector('#peekBtn').hidden = true;
document.querySelector('#again').onclick = () => location.reload();
import { project } from './game/court.js';
import { cur, phase } from './game/play.js';
import { RALLIES, formation } from './game/scenario.js';
import { S } from './game/scoring.js';
import { computeAxes } from './result/view.js';

window.PBTI = { state: S, project, computeAxes, phase: () => phase, cur: () => cur, RALLIES, formation };
