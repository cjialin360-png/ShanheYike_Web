import scrollSheet from './assets/four-scrolls.png';

export function mountScrolls(game) {
  const stage = document.createElement('div');
  stage.className = 'scroll-stage';
  stage.setAttribute('aria-label', '四幅并列画卷');
  const backdrop = document.createElement('div');
  backdrop.className = 'scroll-backdrop';
  backdrop.style.backgroundImage = `url("${scrollSheet}")`;
  stage.append(backdrop);
  game.append(stage);
  const bounds = [
    { left: 1.86, width: 22.95 },
    { left: 26.18, width: 23.13 },
    { left: 50.69, width: 22.95 },
    { left: 75.13, width: 23.07 },
  ];
  const scrolls = bounds.map(({ left, width }, slot) => {
    const scroll = document.createElement('section');
    scroll.className = 'scroll'; scroll.dataset.slot = slot;
    scroll.setAttribute('aria-label', `画卷 ${slot + 1}`);
    scroll.style.left = `${left}%`; scroll.style.width = `${width}%`;
    scroll.innerHTML = '<div class="paper"></div>';
    stage.append(scroll); return scroll;
  });
  const covers = bounds.map(({ left, width }, slot) => {
    if (slot === 1) return null;
    const cover = document.createElement('div');
    cover.className = 'scroll-reveal-cover';
    cover.dataset.slot = slot;
    cover.style.left = `${left}%`;
    cover.style.width = `${width}%`;
    stage.append(cover);
    return cover;
  });
  scrolls.stage = stage;
  scrolls.backdrop = backdrop;
  scrolls.covers = covers;
  return scrolls;
}
export function renderScrolls(scrolls, state) {
  const active = new Set(state.layers.map((layer) => layer.id));
  for (const node of document.querySelectorAll('.artwork')) {
    if (!active.has(node.dataset.layerId) && node !== state.drag?.artwork) node.remove();
  }
  for (const layer of state.layers) {
    const paper = scrolls[layer.slot].querySelector('.paper');
    let item = document.querySelector(`.artwork[data-layer-id="${layer.id}"]`);
    if (!item) {
      item = document.createElement('div'); item.dataset.layerId = layer.id;
      item.setAttribute('role', 'group'); item.setAttribute('aria-label', layer.name);
    }
    if (state.drag?.artwork === item) continue;
    item.className = `artwork ${state.selectedId === layer.id ? 'is-selected' : ''}`;
    item.style.setProperty('--art-color', layer.color);
    item.style.transform = `translate(${layer.x}%, ${layer.y}%)`;
    if (layer.imageSrc) {
      let image = item.querySelector('.topic-image');
      if (!image) { image = document.createElement('img'); image.className = 'topic-image'; image.alt = '白虎岭山水画'; image.draggable = false; item.append(image); }
      image.src = layer.imageSrc;
    } else {
      item.querySelector('.topic-image')?.remove();
    }
    if (item.parentElement !== paper) paper.append(item);
  }
}
