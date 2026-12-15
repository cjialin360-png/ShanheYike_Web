import mapImagePath from './assets/journey-map.png';
import sideScrollPath from './assets/map-side-scroll.png';
import { MAP_LOCATIONS, SIDE_SCROLLS } from './map-data.js';
import { makeScrollTitle } from './scroll-title.js';
import { guide } from './action-guide.js';

function mountSideScrolls(mapStage, onSelect) {
  const stack = document.createElement('div');
  stack.className = 'map-side-scrolls';
  stack.style.setProperty('--roller-image', `url("${sideScrollPath}")`);

  let preview = null;
  function selectPreview(row) {
    preview?.classList.remove('is-preview');
    preview = row;
    preview?.classList.add('is-preview');
  }

  SIDE_SCROLLS.forEach(({ id, title, angle, peek }, index) => {
    const location = MAP_LOCATIONS.find((place) => place.id === id);
    const row = document.createElement('button');
    row.type = 'button';
    row.setAttribute('aria-label', `${title}，${location.name}`);
    row.className = 'map-side-scroll';
    if (location.storyEntry?.available) row.dataset.playable = '';
    row.style.setProperty('--tilt', `${angle}deg`);
    row.style.setProperty('--peek', `${peek}cqw`);
    row.style.setProperty('--delay', `${300 + index * 105}ms`);
    row.append(document.createElement('span'), makeScrollTitle(id, title));
    row.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') selectPreview(row);
    });
    row.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse' && preview === row) selectPreview(null);
    });
    row.addEventListener('click', (event) => {
      const touch = event.pointerType === 'touch' || (event.detail && matchMedia('(hover: none)').matches);
      if (touch && preview !== row) {
        selectPreview(row);
        return;
      }
      selectPreview(null);
      onSelect(location, row);
    });
    stack.append(row);
  });

  mapStage.addEventListener('pointerdown', (event) => {
    if (!stack.contains(event.target)) selectPreview(null);
  });
  document.fonts.load('100px "Zhi Mang Xing"', SIDE_SCROLLS[0].title).catch(() => {});
  const rollers = new Image();
  rollers.src = sideScrollPath;
  rollers.decode().then(() => mapStage.append(stack)).catch((error) => {
    console.error('侧边卷轴加载失败', error);
  });
  return stack;
}

function addSection(parent, title, text) {
  const section = document.createElement('section');
  section.className = 'map-modal-section';
  const heading = document.createElement('h3');
  heading.textContent = title;
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  section.append(heading, paragraph);
  parent.append(section);
}

export function mountMap(game, { onEnterStory }) {
  const mapStage = document.createElement('section');
  mapStage.className = 'map-stage';
  mapStage.setAttribute('aria-label', '西游记横向地图');

  const image = document.createElement('img');
  image.className = 'map-image';
  image.src = mapImagePath;
  image.alt = '西游记横向地图卷轴';
  image.draggable = false;
  mapStage.append(image);
  const sideScrolls = mountSideScrolls(mapStage, (location, button) => {
    if (location.storyEntry?.available) onEnterStory(location);
    else showLocation(location, button);
  });

  const modal = document.createElement('div');
  modal.className = 'map-modal-layer';
  modal.hidden = true;

  const dialog = document.createElement('section');
  dialog.className = 'map-modal-card';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');

  const header = document.createElement('header');
  header.className = 'map-modal-header';
  const title = document.createElement('h2');
  title.className = 'map-modal-title';
  title.id = 'map-modal-title';
  dialog.setAttribute('aria-labelledby', title.id);
  const closeButton = document.createElement('button');
  closeButton.className = 'map-modal-close';
  closeButton.type = 'button';
  closeButton.setAttribute('aria-label', '关闭地点介绍');
  closeButton.textContent = '×';
  header.append(title, closeButton);

  const content = document.createElement('div');
  content.className = 'map-modal-content';
  const chapter = document.createElement('a');
  chapter.className = 'map-modal-chapter';
  chapter.target = '_blank';
  chapter.rel = 'noreferrer';
  const sections = document.createElement('div');
  sections.className = 'map-modal-sections';
  const actions = document.createElement('div');
  actions.className = 'map-modal-actions';
  content.append(sections);
  actions.append(chapter);
  // Keep the action and its guide visible even when the text must scroll.
  dialog.append(header, content, actions);
  modal.append(dialog);
  game.append(mapStage, modal);

  let focusedHotspot = null;
  let storyButton = null;

  function guideMap() {
    // The rest of this roller extends beyond the right edge of the viewport.
    guide(sideScrolls.querySelector('[data-playable]'), { x: .12, y: .68, size: 55 });
  }

  function hideModal(restoreFocus = true) {
    modal.hidden = true;
    if (restoreFocus && focusedHotspot?.isConnected) focusedHotspot.focus();
    focusedHotspot = null;
    storyButton = null;
    if (restoreFocus) guideMap();
  }

  function showLocation(location, hotspotButton) {
    focusedHotspot = hotspotButton;
    title.textContent = location.name;
    chapter.textContent = '《西游记》' + location.chapterText;
    chapter.href = location.sourceUrl;
    sections.replaceChildren();
    addSection(sections, location.placeTitle, location.environmentText);
    addSection(sections, location.relationTitle, location.charactersText);
    addSection(sections, location.storyTitle, location.storyText);

    actions.replaceChildren(chapter);
    if (location.storyEntry?.available) {
      storyButton = document.createElement('button');
      storyButton.type = 'button';
      storyButton.className = 'map-story-button';
      storyButton.textContent = location.storyEntry.label;
      storyButton.addEventListener('click', () => {
        hideModal(false);
        onEnterStory(location);
      });
      actions.append(storyButton);
    }

    modal.hidden = false;
    content.scrollTop = 0;
    closeButton.focus();
    guide(storyButton || closeButton);
  }

  MAP_LOCATIONS.forEach((location) => {
    const hotspot = document.createElement('button');
    hotspot.type = 'button';
    hotspot.className = 'map-hotspot';
    hotspot.setAttribute('aria-label', location.name);
    hotspot.title = location.name;
    Object.assign(hotspot.style, location.hotspot);
    hotspot.addEventListener('click', () => showLocation(location, hotspot));
    mapStage.append(hotspot);
  });

  closeButton.addEventListener('click', () => hideModal());
  modal.addEventListener('click', (event) => {
    if (event.target === modal) hideModal();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) hideModal();
  });

  image.decode()
    .then(() => mapStage.classList.add('is-ready'))
    .catch(() => mapStage.classList.add('is-ready'));

  return {
    root: mapStage,
    hide() {
      mapStage.classList.add('is-hidden');
    },
    show() {
      mapStage.classList.remove('is-hidden');
      guideMap();
    },
  };
}
