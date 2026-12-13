import './style.css';
import scrollSheet from './assets/four-scrolls.png';
import closedRollers from './assets/closed-rollers.png';
import openScroll from './assets/open-scroll.png';
import whiteTigerRidge from './assets/white-tiger-ridge.png';
import forestFrame from './assets/white-tiger-forest-frame.png';
import zoomControl from './assets/zoom-control.png';
import forestTransition from './assets/forest-transition.webm';
import tangSpeechBubble from './assets/tang-speech-bubble.png';
import tangPeach from './assets/tang-peach.png';
import forestExit from './assets/forest-exit.webm';
import interactionGlow from './assets/interaction-glow.webm';
import { createInitialState, resetState } from './state.js';
import { mountScrolls, renderScrolls } from './scrolls.js';
import { mountMap } from './map.js';
import { startDrag, updateDrag, finishDrag } from './interaction.js';
import { mountOpening } from './opening.js';

const DESIGN_WIDTH = 1671;
const DESIGN_HEIGHT = 941;
const CENTER_Y = 470.5;
const OPEN_TOP = 62;
const OPEN_BOTTOM = 879;
const TRAVEL = Math.min(CENTER_Y - OPEN_TOP, OPEN_BOTTOM - CENTER_Y);
const ENTRANCE_DURATION = 3500;
const HOLD_AFTER_OPEN = 600;
const MORPH_DURATION = 500;
const MOVE_DURATION = 1100;
const HOLD_AT_TARGET = 500;

const state = createInitialState();
const game = document.querySelector('#game');
const scrollNodes = mountScrolls(game, scrollSheet);
const stage = scrollNodes.stage;
let entranceComplete = false;
let entranceStarted = false;
let forestRunToken = 0;
let forestDragCancel = null;
const storyAssetsReady = Promise.all([
  preload(scrollSheet),
  preload(closedRollers),
  preload(openScroll),
  preload(whiteTigerRidge),
]);

async function enterStory(location) {
  if (!location.storyEntry?.available) return;

  if (entranceComplete) {
    mapView.hide();
    game.classList.add('is-scroll-active');
    stage.classList.remove('is-closed');
    mountForestZoom();
    return;
  }
  if (entranceStarted) return;

  entranceStarted = true;
  try {
    await storyAssetsReady;
  } catch (error) {
    console.error('卷轴开场资源加载失败：', error);
  }

  mapView.hide();
  game.classList.add('is-scroll-active');
  stage.classList.remove('is-closed');
  playEntrance().catch((error) => {
    console.error('卷轴开场动画失败：', error);
    stage.classList.add('is-ready', 'is-arrived', 'is-interactive');
    game.classList.add('is-interactive');
    entranceComplete = true;
    render();
  });
}

const mapView = mountMap(game, { onEnterStory: enterStory });
mapView.hide();
mountOpening(game, { onComplete: () => mapView.show() });

function render() {
  renderScrolls(scrollNodes, state);
}

function mountForestZoom() {
  const paper = scrollNodes[1].querySelector('.paper');
  const artwork = paper.querySelector('.artwork[data-layer-id="white-tiger-ridge"]');
  if (!artwork || artwork.querySelector('.forest-composition')) return;
  const runToken = ++forestRunToken;

  const composition = document.createElement('div');
  composition.className = 'forest-composition';
  composition.setAttribute('aria-hidden', 'true');
  const frame = document.createElement('img');
  frame.className = 'forest-frame';
  frame.src = forestFrame;
  frame.alt = '';
  const video = document.createElement('video');
  video.className = 'forest-transition';
  video.src = forestTransition;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const exitVideo = document.createElement('video');
  exitVideo.className = 'forest-exit';
  exitVideo.src = forestExit;
  exitVideo.muted = true;
  exitVideo.playsInline = true;
  exitVideo.preload = 'auto';
  exitVideo.setAttribute('aria-hidden', 'true');
  composition.append(frame, video, exitVideo);
  artwork.append(composition);

  frame.addEventListener('pointerdown', (event) => {
    if (!composition.classList.contains('is-characters-gone') || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();

    const frameRect = frame.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const dragLayer = document.createElement('div');
    dragLayer.className = 'forest-floating-layer is-dragging';
    dragLayer.style.left = `${frameRect.left - stageRect.left}px`;
    dragLayer.style.top = `${frameRect.top - stageRect.top}px`;
    dragLayer.style.width = `${frameRect.width}px`;
    dragLayer.style.height = `${frameRect.height}px`;
    dragLayer.append(frame);
    stage.append(dragLayer);

    const offsetX = event.clientX - frameRect.left;
    const offsetY = event.clientY - frameRect.top;
    const move = (moveEvent) => {
      if (moveEvent.pointerId !== event.pointerId) return;
      dragLayer.style.left = `${moveEvent.clientX - stageRect.left - offsetX}px`;
      dragLayer.style.top = `${moveEvent.clientY - stageRect.top - offsetY}px`;
    };
    const cleanup = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', cancel);
      forestDragCancel = null;
    };
    const cancel = (cancelEvent) => {
      if (cancelEvent.pointerId !== event.pointerId) return;
      abortDrag();
    };
    const abortDrag = () => {
      cleanup();
      dragLayer.remove();
      if (composition.isConnected) composition.append(frame);
    };
    const finish = (upEvent) => {
      if (upEvent.pointerId !== event.pointerId) return;
      cleanup();
      const targetPaper = scrollNodes
        .map((scroll, slot) => ({ paper: scroll.querySelector('.paper'), slot }))
        .filter(({ slot }) => slot !== 1)
        .find(({ paper }) => {
          const rect = paper.getBoundingClientRect();
          return upEvent.clientX >= rect.left && upEvent.clientX <= rect.right
            && upEvent.clientY >= rect.top && upEvent.clientY <= rect.bottom;
        });
      if (!targetPaper) {
        dragLayer.remove();
        if (composition.isConnected) composition.append(frame);
        return;
      }
      dragLayer.classList.remove('is-dragging');
      dragLayer.classList.add('is-placed');
      dragLayer.style.left = '';
      dragLayer.style.top = '';
      dragLayer.style.width = '';
      dragLayer.style.height = '';
      targetPaper.paper.append(dragLayer);
    };
    forestDragCancel = abortDrag;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', cancel);
  });

  const button = document.createElement('button');
  button.className = 'forest-zoom-button';
  button.type = 'button';
  button.setAttribute('aria-label', '缩小白虎岭画面，进入丛林');
  const iconWindow = document.createElement('span');
  iconWindow.className = 'forest-zoom-icon-window';
  const icon = document.createElement('img');
  icon.src = zoomControl;
  icon.alt = '';
  iconWindow.append(icon);
  button.append(iconWindow);
  artwork.append(button);

  button.addEventListener('click', async () => {
    button.remove();
    composition.classList.add('is-entering');
    await wait(900);
    if (runToken !== forestRunToken || !composition.isConnected) return;
    composition.classList.add('is-playing');
    video.addEventListener('ended', () => {
      if (runToken !== forestRunToken || !composition.isConnected) return;
      composition.classList.add('is-frozen');
      playForestExit(artwork, composition, video, exitVideo, runToken).catch((error) => {
        console.error('人物离场动画失败：', error);
        mountForestReturnHint(artwork, composition, video, exitVideo, runToken);
      });
    }, { once: true });
    try {
      await video.play();
    } catch (error) {
      console.error('丛林过渡动画播放失败：', error);
      composition.classList.add('is-frozen');
    }
  }, { once: true });
}

async function showTangPeachDialogue(artwork) {
  const dialogue = document.createElement('div');
  dialogue.className = 'tang-dialogue';
  dialogue.setAttribute('aria-hidden', 'true');

  const bubble = document.createElement('img');
  bubble.className = 'tang-dialogue-bubble';
  bubble.src = tangSpeechBubble;
  bubble.alt = '';
  bubble.draggable = false;

  const peach = document.createElement('img');
  peach.className = 'tang-dialogue-peach';
  peach.src = tangPeach;
  peach.alt = '';
  peach.draggable = false;

  dialogue.append(bubble, peach);
  artwork.append(dialogue);

  await nextFrame();
  await nextFrame();
  bubble.classList.add('is-visible');
  await wait(300);
  peach.classList.add('is-visible');
  return dialogue;
}

async function playForestExit(artwork, composition, video, exitVideo, runToken) {
  const dialogue = await showTangPeachDialogue(artwork);
  if (runToken !== forestRunToken || !composition.isConnected) return;
  await wait(900);
  if (runToken !== forestRunToken || !composition.isConnected) return;
  dialogue.classList.add('is-leaving');
  await wait(280);
  if (runToken !== forestRunToken || !composition.isConnected) return;

  await waitForVideoFrame(exitVideo);
  composition.classList.add('is-exiting-characters');
  exitVideo.classList.add('is-visible');
  exitVideo.currentTime = 0;

  const exitComplete = new Promise((resolve) => {
    exitVideo.addEventListener('ended', resolve, { once: true });
    exitVideo.addEventListener('pause', resolve, { once: true });
  });
  try {
    await exitVideo.play();
    await exitComplete;
  } catch (error) {
    console.error('人物离场视频无法播放：', error);
  }
  if (runToken !== forestRunToken || !composition.isConnected) return;

  video.pause();
  exitVideo.pause();
  composition.classList.add('is-characters-gone');
  mountForestReturnHint(artwork, composition, video, exitVideo, runToken);
}

function mountForestReturnHint(artwork, composition, video, exitVideo, runToken) {
  if (runToken !== forestRunToken || !composition.isConnected) return;
  const button = document.createElement('button');
  button.className = 'forest-interaction-trigger';
  button.type = 'button';
  button.setAttribute('aria-label', '点击白虎岭收起丛林画面');

  const glow = document.createElement('video');
  glow.className = 'forest-interaction-glow';
  glow.src = interactionGlow;
  glow.muted = true;
  glow.loop = true;
  glow.playsInline = true;
  glow.preload = 'auto';
  glow.setAttribute('aria-hidden', 'true');
  button.append(glow);
  artwork.append(button);

  nextFrame().then(() => button.classList.add('is-visible'));
  glow.play().catch((error) => console.warn('光圈提示动画无法自动播放：', error));

  button.addEventListener('click', async () => {
    button.remove();
    composition.classList.add('is-returning');
    await wait(950);
    if (runToken !== forestRunToken || !composition.isConnected) return;
    video.pause();
    exitVideo.pause();
    composition.classList.remove(
      'is-entering', 'is-playing', 'is-frozen', 'is-exiting-characters',
      'is-characters-gone', 'is-returning',
    );
  }, { once: true });
}

function resetForestZoom() {
  forestRunToken += 1;
  forestDragCancel?.();
  const artwork = scrollNodes[1].querySelector('.artwork[data-layer-id="white-tiger-ridge"]');
  if (!artwork) return;

  stage.querySelectorAll('.forest-floating-layer').forEach((layer) => layer.remove());
  artwork.querySelectorAll('.forest-composition, .tang-dialogue, .forest-zoom-button, .forest-interaction-trigger')
    .forEach((layer) => {
      layer.querySelectorAll('video').forEach((video) => {
        video.pause();
        video.removeAttribute('src');
        video.load();
      });
      layer.remove();
    });
}

function waitForVideoFrame(video) {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      video.removeEventListener('loadeddata', finish);
      video.removeEventListener('error', finish);
      resolve();
    };
    video.addEventListener('loadeddata', finish, { once: true });
    video.addEventListener('error', finish, { once: true });
  });
}

function wait(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

function preload(url) {
  const image = new Image();
  image.src = url;
  return image.decode();
}

function makeFullStageImage(className, imageUrl) {
  const layer = document.createElement('div');
  layer.className = className;
  layer.style.backgroundImage = `url("${imageUrl}")`;
  return layer;
}

function makeRoller(className) {
  const roller = document.createElement('div');
  roller.className = `opening-roller ${className}`;
  const image = document.createElement('img');
  image.src = closedRollers;
  image.alt = '';
  image.draggable = false;
  roller.append(image);
  return roller;
}

function makeOpening(artwork) {
  const opening = document.createElement('div');
  opening.className = 'opening-sequence';

  const fullScroll = makeFullStageImage('opening-fullscroll', openScroll);
  const artWindow = document.createElement('div');
  artWindow.className = 'opening-art-window';
  const heartHost = document.createElement('div');
  heartHost.className = 'opening-heart-host';
  heartHost.append(artwork);
  artWindow.append(heartHost);

  const panelGroup = document.createElement('div');
  panelGroup.className = 'opening-panel-group';
  const panelBackground = makeFullStageImage('opening-panel-background', scrollSheet);
  const panelArtWindow = document.createElement('div');
  panelArtWindow.className = 'opening-panel-art-window';
  const panelHeartHost = document.createElement('div');
  panelHeartHost.className = 'opening-panel-heart-host';
  panelArtWindow.append(panelHeartHost);
  panelGroup.append(panelBackground, panelArtWindow);

  opening.append(
    fullScroll,
    artWindow,
    panelGroup,
    makeRoller('opening-roller-top'),
    makeRoller('opening-roller-bottom'),
  );

  return { opening, fullScroll, artWindow, panelGroup, panelBackground, heartHost, panelHeartHost };
}

function setRevealProgress(opening, progress, stageHeight) {
  const height = stageHeight || DESIGN_HEIGHT;
  const travel = TRAVEL * progress;
  const top = CENTER_Y - travel;
  const bottom = CENTER_Y + travel;
  const clipPath = `inset(${(top / DESIGN_HEIGHT) * 100}% 0 ${
    ((DESIGN_HEIGHT - bottom) / DESIGN_HEIGHT) * 100
  }% 0)`;

  opening.fullScroll.style.clipPath = clipPath;
  opening.artWindow.style.clipPath = clipPath;
  opening.opening.querySelector('.opening-roller-top').style.transform =
    `translate3d(0, ${(-travel / DESIGN_HEIGHT) * height}px, 0)`;
  opening.opening.querySelector('.opening-roller-bottom').style.transform =
    `translate3d(0, ${(travel / DESIGN_HEIGHT) * height}px, 0)`;
}

function playReveal(opening) {
  return new Promise((resolve) => {
    const startedAt = performance.now();
    const frame = (now) => {
      const progress = Math.min(1, (now - startedAt) / ENTRANCE_DURATION);
      setRevealProgress(opening, progress, stage.getBoundingClientRect().height);
      if (progress < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
}

function waitForTransition(element, property, duration) {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      element.removeEventListener('transitionend', onEnd);
      window.clearTimeout(fallback);
      resolve();
    };
    const onEnd = (event) => {
      if (event.target === element && event.propertyName === property) finish();
    };
    const fallback = window.setTimeout(finish, duration + 100);
    element.addEventListener('transitionend', onEnd);
  });
}

async function playEntrance() {
  const artwork = document.querySelector('.artwork[data-layer-id="white-tiger-ridge"]');

  const opening = makeOpening(artwork);
  setRevealProgress(opening, 0, stage.getBoundingClientRect().height);
  stage.append(opening.opening);
  stage.classList.add('is-ready');
  await nextFrame();
  await nextFrame();

  await playReveal(opening);
  await wait(HOLD_AFTER_OPEN);

  // Move the same artwork node between identical on-screen paper rectangles.
  // The background artwork crossfades below it; the painting itself never flashes or rescales.
  opening.panelHeartHost.append(artwork);
  opening.opening.classList.add('is-morphing');
  await waitForTransition(opening.panelBackground, 'opacity', MORPH_DURATION);

  opening.opening.classList.add('is-moving');
  await waitForTransition(opening.panelGroup, 'transform', MOVE_DURATION);
  await wait(HOLD_AT_TARGET);

  // The panel crop now exactly overlays the matching crop in the final sheet.
  // Swap layers in one task, so the browser never paints an intermediate frame.
  scrollNodes[1].querySelector('.paper').append(artwork);
  stage.classList.add('is-arrived');
  opening.opening.remove();

  await wait(500);
  for (const slot of [0, 2, 3]) {
    const cover = scrollNodes.covers.get(slot);
    cover.classList.add('is-revealed');
    await wait(400);
  }

  entranceComplete = true;
  stage.classList.add('is-interactive');
  game.classList.add('is-interactive');
  render();
  mountForestZoom();
}

game.addEventListener('pointerdown', (event) => {
  if (!entranceComplete) return;
  if (event.target.closest('.forest-zoom-button, .forest-interaction-trigger')) return;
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

document.querySelector('#return-map').addEventListener('click', () => {
  resetForestZoom();
  game.classList.remove('is-scroll-active');
  stage.classList.add('is-closed');
  mapView.show();
});

render();
