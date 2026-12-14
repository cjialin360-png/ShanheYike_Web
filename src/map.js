import mapImagePath from './assets/journey-map.png';
import sideScrollPath from './assets/map-side-scroll.png';
import { MAP_LOCATIONS, SIDE_SCROLLS } from './map-data.js';
import { makeScrollTitle } from './scroll-title.js';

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

function addImagePlaceholder(parent, title, imagePath) {
  const card = document.createElement('div');
  card.className = 'map-image-placeholder';
  card.setAttribute('aria-label', title);
  if (imagePath) {
    const image = document.createElement('img');
    image.src = imagePath;
    image.alt = title;
    card.append(image);
  } else {
    const caption = document.createElement('span');
    caption.textContent = `${title}占位图，待提供`;
    card.append(caption);
  }
  parent.append(card);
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
  mountSideScrolls(mapStage, (location, button) => {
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
  const chapter = document.createElement('p');
  chapter.className = 'map-modal-chapter';
  const sections = document.createElement('div');
  sections.className = 'map-modal-sections';
  const images = document.createElement('div');
  images.className = 'map-modal-images';
  const actions = document.createElement('div');
  actions.className = 'map-modal-actions';
  const source = document.createElement('p');
  source.className = 'map-modal-source';
  content.append(chapter, sections, source, images, actions);
  dialog.append(header, content);
  modal.append(dialog);
  game.append(mapStage, modal);

  let focusedHotspot = null;
  let storyButton = null;

  function hideModal(restoreFocus = true) {
    modal.hidden = true;
    if (restoreFocus && focusedHotspot?.isConnected) focusedHotspot.focus();
    focusedHotspot = null;
    storyButton = null;
  }

  function showLocation(location, hotspotButton) {
    focusedHotspot = hotspotButton;
    title.textContent = location.name;
    chapter.textContent = `对应原著回目：${location.chapterText}`;
    sections.replaceChildren();
    addSection(sections, '地点环境介绍', location.environmentText);
    addSection(sections, '相关妖怪及人物', location.charactersText);
    addSection(sections, '故事情节介绍', location.storyText);
    addSection(sections, '原著文本摘录', location.excerptText);

    source.replaceChildren(location.sourceText);
    if (location.sourceUrl) {
      const link = document.createElement('a');
      link.href = location.sourceUrl;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.textContent = '查看对应原著章节';
      source.append(' ', link);
    }

    images.replaceChildren();
    addImagePlaceholder(images, '场景插画', location.sceneImagePath);
    addImagePlaceholder(images, '角色图片', location.characterImagePath);

    actions.replaceChildren();
    if (location.storyEntry) {
      storyButton = document.createElement('button');
      storyButton.type = 'button';
      storyButton.className = 'map-story-button';
      storyButton.textContent = location.storyEntry.available
        ? location.storyEntry.label
        : `${location.storyEntry.label}（待接入）`;
      storyButton.disabled = !location.storyEntry.available;
      if (!location.storyEntry.available) {
        storyButton.title = '该地点的剧情模块尚未接入';
      }
      storyButton.addEventListener('click', () => {
        if (!location.storyEntry.available) return;
        hideModal(false);
        onEnterStory(location);
      });
      actions.append(storyButton);
    }

    modal.hidden = false;
    closeButton.focus();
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
    },
  };
}
