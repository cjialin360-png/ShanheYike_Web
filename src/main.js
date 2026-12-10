import './style.css';
import scrollSheet from './assets/four-scrolls.png';
import { createInitialState, resetState } from './state.js';
import { mountScrolls, renderScrolls } from './scrolls.js';
import { startDrag, updateDrag, finishDrag } from './interaction.js';
const state = createInitialState();
const game = document.querySelector('#game');
const scrollNodes = mountScrolls(game);
const stage = scrollNodes.stage;
let entranceComplete = false;
function render() { renderScrolls(scrollNodes, state); }
function playEntrance() {
  const stageRect = stage.getBoundingClientRect();
  const opening = document.createElement('div');
  opening.className = 'opening-scroll';
  opening.style.backgroundImage = `url("${scrollSheet}")`;
  opening.style.backgroundSize = `${stageRect.width}px ${stageRect.height}px`;
  opening.style.backgroundPosition = `${-stageRect.width * 0.2618}px 0px`;
  const paper = document.createElement('div'); paper.className = 'paper'; opening.append(paper);
  const art = document.querySelector('.artwork[data-layer-id="white-tiger-ridge"]');
  paper.append(art);
  stage.classList.add('is-intro'); stage.append(opening);
  opening.addEventListener('animationend', () => {
    scrollNodes[1].querySelector('.paper').append(art);
    opening.remove(); stage.classList.remove('is-intro');
    entranceComplete = true; render();
  }, { once: true });
  requestAnimationFrame(() => opening.classList.add('is-playing'));
}
game.addEventListener('pointerdown', (event) => {
  if (!entranceComplete) return;
  const surface = event.target.closest('.artwork'); if (!surface) return;
  state.selectedId = surface.dataset.layerId;
  startDrag(state, surface.dataset.layerId, event, scrollNodes);
  surface.setPointerCapture(event.pointerId); event.preventDefault();
});
window.addEventListener('pointermove', (event) => { if (entranceComplete) updateDrag(state, event); });
window.addEventListener('pointerup', () => { if (entranceComplete && finishDrag(state, scrollNodes)) render(); });
window.addEventListener('pointercancel', () => { if (entranceComplete && finishDrag(state, scrollNodes, true)) render(); });
document.querySelector('#reset').addEventListener('click', () => { resetState(state); render(); });
render(); playEntrance();
