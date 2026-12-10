import './style.css';
import scrollSheet from './assets/four-scrolls.png';
import rollerSheet from './assets/double-rollers.png';
import { createInitialState, resetState } from './state.js';
import { mountScrolls, renderScrolls } from './scrolls.js';
import { startDrag, updateDrag, finishDrag } from './interaction.js';

const state = createInitialState();
const game = document.querySelector('#game');
const scrollNodes = mountScrolls(game);
const stage = scrollNodes.stage;
let entranceComplete = false;

function render() {
  renderScrolls(scrollNodes, state);
}

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function makeSheetLayer(className, stageRect) {
  const layer = document.createElement('div');
  layer.className = className;
  layer.style.backgroundImage = `url("${scrollSheet}")`;
  layer.style.backgroundSize = `${stageRect.width}px ${stageRect.height}px`;
  layer.style.backgroundPosition = `${-stageRect.width * 0.2618}px 0px`;
  return layer;
}

function makeRoller(className, imageOffset) {
  const roller = document.createElement('div');
  roller.className = `opening-roller ${className}`;
  const image = document.createElement('img');
  image.src = rollerSheet;
  image.alt = '';
  image.draggable = false;
  image.style.transform = `translateY(-${imageOffset}%)`;
  roller.append(image);
  return roller;
}

async function playEntrance() {
  const stageRect = stage.getBoundingClientRect();
  const opening = document.createElement('div');
  opening.className = 'opening-scroll';

  const nativeLayer = makeSheetLayer('opening-native', stageRect);
  const nativePaper = document.createElement('div');
  nativePaper.className = 'paper';
  nativeLayer.append(nativePaper);

  const revealLayer = makeSheetLayer('opening-reveal', stageRect);
  const revealPaper = document.createElement('div');
  revealPaper.className = 'paper';
  revealLayer.append(revealPaper);

  const artwork = document.querySelector('.artwork[data-layer-id="white-tiger-ridge"]');
  revealPaper.append(artwork);
  opening.append(nativeLayer, revealLayer);
  opening.append(makeRoller('opening-roller-top', 43.28));
  opening.append(makeRoller('opening-roller-bottom', 50.18));
  stage.classList.add('is-intro');
  stage.append(opening);

  const revealFinished = new Promise((resolve) => {
    const onAnimationEnd = (event) => {
      if (event.target !== revealLayer || event.animationName !== 'scroll-reveal') return;
      revealLayer.removeEventListener('animationend', onAnimationEnd);
      resolve();
    };
    revealLayer.addEventListener('animationend', onAnimationEnd);
  });
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  opening.classList.add('is-playing');
  await revealFinished;

  // Keep the painting at its natural size; only the reveal window has moved.
  nativePaper.append(artwork);
  opening.classList.add('is-settling');
  await wait(1000);

  opening.classList.add('is-moving');
  await wait(1600);
  await wait(1000);

  scrollNodes[1].querySelector('.paper').append(artwork);
  stage.classList.add('is-arrived');
  opening.remove();
  stage.classList.remove('is-intro');
  stage.classList.add('is-uncovering');
  await wait(800);

  stage.classList.remove('is-arrived', 'is-uncovering');
  entranceComplete = true;
  render();
}

game.addEventListener('pointerdown', (event) => {
  if (!entranceComplete) return;
  const surface = event.target.closest('.artwork');
  if (!surface) return;
  state.selectedId = surface.dataset.layerId;
  startDrag(state, surface.dataset.layerId, event, scrollNodes);
  surface.setPointerCapture(event.pointerId);
  event.preventDefault();
});

window.addEventListener('pointermove', (event) => {
  if (entranceComplete) updateDrag(state, event);
});
window.addEventListener('pointerup', () => {
  if (entranceComplete && finishDrag(state, scrollNodes)) render();
});
window.addEventListener('pointercancel', () => {
  if (entranceComplete && finishDrag(state, scrollNodes, true)) render();
});

document.querySelector('#reset').addEventListener('click', () => {
  if (!entranceComplete) return;
  resetState(state);
  render();
});

render();
playEntrance();
