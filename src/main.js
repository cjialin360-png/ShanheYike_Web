import './style.css';
import scrollSheet from './assets/four-scrolls.png';
import closedRollers from './assets/closed-rollers.png';
import openScroll from './assets/open-scroll.png';
import whiteTigerRidge from './assets/white-tiger-ridge.png';
import forestFrame from './assets/white-tiger-forest-frame.png';
import forestRight from './assets/forest-right.png';
import zoomControl from './assets/zoom-control.png';
import forestTransition from './assets/forest-transition.webm';
import tangSpeechBubble from './assets/tang-speech-bubble.png';
import tangPeach from './assets/tang-peach.png';
import forestExit from './assets/forest-exit.webm';
import whiteBoneAppearance from './assets/white-bone-appearance.mp4';
import changeToMaiden from './assets/scene-9.webm';
import whiteBoneUp from './assets/white-bone-up.png';
import whiteBoneDown from './assets/white-bone-down.png';
import whiteBoneThought from './assets/white-bone-thought.png';
import { createInitialState, resetState } from './state.js';
import { mountScrolls, renderScrolls } from './scrolls.js';
import { mountMap } from './map.js';
import { startDrag, updateDrag, finishDrag } from './interaction.js';
import { mountOpening } from './opening.js';
import { mountCaveScene } from './cave-scene.js';
import { guide, guideFoliage, restartGuide } from './action-guide.js';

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
let disposeCaveScene = null;
const storyAssetsReady = Promise.all([
  preload(scrollSheet),
  preload(closedRollers),
  preload(openScroll),
  preload(whiteTigerRidge),
]);

async function enterStory(location) {
  if (!location.storyEntry?.available) return;
  guide();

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
  const artwork = scrollNodes.artworkById.get('white-tiger-ridge');
  if (!artwork || artwork.querySelector('.forest-composition')) return;
  const runToken = ++forestRunToken;
  const boneFlow = { forest: null, busy: false };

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
    if (boneFlow.forest || !composition.classList.contains('is-characters-gone') || event.button !== 0) return;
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
      const target = scrollNodes
        .map((scroll, slot) => ({ paper: scroll.querySelector('.paper'), slot }))
        .filter(({ paper }) => !paper.contains(artwork))
        .find(({ paper }) => {
          const rect = paper.getBoundingClientRect();
          return upEvent.clientX >= rect.left && upEvent.clientX <= rect.right
            && upEvent.clientY >= rect.top && upEvent.clientY <= rect.bottom;
        });
      if (!target) {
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
      const targetArtwork = target.paper.querySelector('.artwork');
      if (!targetArtwork) {
        dragLayer.remove();
        if (composition.isConnected) composition.append(frame);
        return;
      }
      targetArtwork.append(dragLayer);
      boneFlow.forest = dragLayer;
      showWhiteBoneUpControl(artwork, boneFlow, runToken);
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
  guide(button);

  button.addEventListener('click', async () => {
    guide();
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
        if (runToken === forestRunToken && composition.isConnected) {
          composition.classList.add('is-characters-gone');
        }
      }).finally(() => {
        if (runToken === forestRunToken && !boneFlow.forest) guideFoliage(frame, stage);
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

function showWhiteBoneUpControl(artwork, boneFlow, runToken) {
  if (artwork.querySelector('.bone-up-control')) return;
  const control = makeBoneControl('bone-up-control', whiteBoneUp, '向上切换到白骨精场景');
  artwork.append(control);
  guide(control);
  control.addEventListener('click', () => {
    if (boneFlow.busy || !artwork.isConnected) return;
    guide();
    control.remove();
    boneFlow.busy = true;
    playWhiteBoneScene(artwork, () => {
      boneFlow.busy = false;
      if (runToken !== forestRunToken || !boneFlow.forest.isConnected) return;
      const arrow = makeBoneControl('forest-right-control', forestRight, '向右展开丛林山景');
      const zoomOut = makeBoneControl('cave-zoom-out', zoomControl, '缩小山洞，走向山坳');
      disposeCaveScene = mountCaveScene(artwork, boneFlow.forest, arrow, zoomOut);
    }, runToken).catch((error) => {
      console.error('白骨精场景播放失败：', error);
      boneFlow.busy = false;
      if (artwork.isConnected && boneFlow.forest.isConnected && runToken === forestRunToken) {
        showWhiteBoneUpControl(artwork, boneFlow, runToken);
      }
    });
  }, { once: true });
}

function makeBoneControl(className, imageUrl, label) {
  const control = document.createElement('button');
  control.className = `bone-control ${className}`;
  control.type = 'button';
  control.setAttribute('aria-label', label);
  const image = document.createElement('img');
  image.src = imageUrl;
  image.alt = '';
  image.draggable = false;
  control.append(image);
  control.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
  });
  return control;
}

async function playWhiteBoneScene(artwork, onReturn, runToken) {
  const scene = document.createElement('div');
  scene.className = 'bone-scene';
  const video = document.createElement('video');
  video.className = 'bone-appearance-video';
  video.src = whiteBoneAppearance;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.setAttribute('aria-label', '白骨精出现动画');
  const sky = document.createElement('canvas');
  sky.className = 'bone-sky';
  const change = document.createElement('video');
  change.className = 'bone-change';
  change.src = changeToMaiden;
  change.muted = true;
  change.playsInline = true;
  change.preload = 'auto';
  change.setAttribute('aria-label', '白骨精变成少女');

  const thought = document.createElement('div');
  thought.className = 'bone-thought';
  thought.setAttribute('aria-hidden', 'true');
  const cloud = document.createElement('img');
  cloud.className = 'bone-thought-cloud';
  cloud.src = whiteBoneThought;
  cloud.alt = '';
  const meatCover = document.createElement('span');
  meatCover.className = 'bone-thought-meat-cover';
  const meatMask = document.createElement('span');
  meatMask.className = 'bone-thought-meat-mask';
  const meat = document.createElement('img');
  meat.src = whiteBoneThought;
  meat.alt = '';
  meat.draggable = false;
  meatMask.append(meat);
  thought.append(cloud, meatCover, meatMask);
  scene.append(video, sky, change, thought);
  artwork.append(scene);

  await waitForVideoFrame(video);
  if (runToken !== forestRunToken || !scene.isConnected) return;
  video.currentTime = 0;
  await waitForSeek(video);
  if (runToken !== forestRunToken || !scene.isConnected) return;
  // The opening frame has the same clouds without the spirit behind them.
  if (video.videoWidth) {
    sky.width = video.videoWidth;
    sky.height = video.videoHeight;
    sky.getContext('2d').drawImage(video, 0, 0);
  }

  artwork.classList.add('is-bone-wiping');
  await wait(720);
  if (runToken !== forestRunToken || !scene.isConnected) return;
  artwork.classList.remove('is-bone-wiping');
  artwork.classList.add('is-bone-scene-open');

  scene.classList.add('is-video-entering');
  await nextFrame();
  await nextFrame();
  scene.classList.add('is-video-arriving');
  await wait(820);
  if (runToken !== forestRunToken || !scene.isConnected) return;

  let thoughtSequence = null;
  const startThoughtWhenSpiritAppears = () => {
    if (thoughtSequence || video.currentTime < 2.45) return;
    thoughtSequence = playWhiteBoneThought(thought);
    video.removeEventListener('timeupdate', startThoughtWhenSpiritAppears);
  };
  video.addEventListener('timeupdate', startThoughtWhenSpiritAppears);
  let finishVideo;
  const videoEnded = new Promise((resolve) => {
    finishVideo = resolve;
    video.addEventListener('ended', resolve, { once: true });
    video.addEventListener('error', resolve, { once: true });
  });
  scene.classList.add('is-playing');
  try {
    await video.play();
  } catch (error) {
    console.error('白骨精视频无法播放：', error);
    finishVideo();
  }
  await videoEnded;
  if (runToken !== forestRunToken || !scene.isConnected) return;
  video.pause();
  scene.classList.add('is-frozen');
  if (!thoughtSequence) thoughtSequence = playWhiteBoneThought(thought);
  await thoughtSequence;
  if (runToken !== forestRunToken || !scene.isConnected) return;

  const changed = new Promise(resolve => {
    change.addEventListener('ended', resolve, { once: true });
    change.addEventListener('error', resolve, { once: true });
    change.addEventListener('emptied', resolve, { once: true });
  });
  try {
    await change.play();
    if (runToken !== forestRunToken || !scene.isConnected) return;
    scene.classList.add('is-changing');
    await changed;
  } catch (error) {
    if (runToken === forestRunToken) console.error('白骨精变身播放失败', error);
  }
  if (runToken !== forestRunToken || !scene.isConnected) return;

  const down = makeBoneControl('bone-down-control', whiteBoneDown, '向下返回白虎岭');
  artwork.append(down);
  guide(down);
  down.addEventListener('click', async () => {
    guide();
    down.remove();
    artwork.classList.add('is-bone-returning');
    scene.classList.add('is-returning');
    await wait(760);
    if (runToken !== forestRunToken || !scene.isConnected) return;
    video.pause();
    scene.remove();
    artwork.classList.remove('is-bone-scene-open', 'is-bone-returning');
    onReturn();
  }, { once: true });
}

async function playWhiteBoneThought(thought) {
  await nextFrame();
  thought.classList.add('is-cloud-visible');
  await wait(450);
  thought.classList.add('is-meat-visible');
  await wait(2850);
  thought.classList.add('is-thought-leaving');
  await wait(700);
  thought.remove();
}

function waitForSeek(video) {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return Promise.resolve();
  return new Promise((resolve) => video.addEventListener('seeked', resolve, { once: true }));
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
}

function resetForestZoom() {
  forestRunToken += 1;
  forestDragCancel?.();
  disposeCaveScene?.();
  disposeCaveScene = null;
  if (finishDrag(state, scrollNodes, true)) render();
  const artwork = scrollNodes.artworkById.get('white-tiger-ridge');
  if (!artwork) return;

  stage.querySelectorAll('.forest-floating-layer').forEach((layer) => layer.remove());
  artwork.classList.remove('is-bone-wiping', 'is-bone-scene-open', 'is-bone-returning');
  artwork.querySelectorAll('.forest-composition, .tang-dialogue, .forest-zoom-button, .bone-scene, .bone-control')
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
  if (event.target.closest('.forest-zoom-button')) return;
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
  restartGuide();
  finishDrag(state, scrollNodes, true);
  resetState(state);
  render();
});

document.querySelector('#return-map').addEventListener('click', () => {
  guide();
  resetForestZoom();
  game.classList.remove('is-scroll-active');
  stage.classList.add('is-closed');
  mapView.show();
});

render();
