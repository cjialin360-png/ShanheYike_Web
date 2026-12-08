import './style.css';
import { createInitialState, resetState } from './state.js';
import { mountScrolls, renderScrolls } from './scrolls.js';
import { startDrag, updateDrag, finishDrag } from './interaction.js';
const state = createInitialState();
const game = document.querySelector('#game');
const scrollNodes = mountScrolls(game);
function render() { renderScrolls(scrollNodes, state); }
game.addEventListener('pointerdown', (event) => {
  const surface = event.target.closest('.artwork'); if (!surface) return;
  state.selectedId = surface.dataset.layerId;
  startDrag(state, surface.dataset.layerId, event, scrollNodes);
  surface.setPointerCapture(event.pointerId); event.preventDefault();
});
window.addEventListener('pointermove', (event) => { updateDrag(state, event); });
window.addEventListener('pointerup', () => { if (finishDrag(state, scrollNodes)) render(); });
window.addEventListener('pointercancel', () => { if (finishDrag(state, scrollNodes, true)) render(); });
document.querySelector('#reset').addEventListener('click', () => { resetState(state); render(); });
render();
