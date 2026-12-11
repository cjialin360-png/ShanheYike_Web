import whiteTigerRidge from './assets/white-tiger-ridge.png';

const DESIGN_WIDTH = 1671;
const DESIGN_HEIGHT = 941;
const PAPER_LEFTS = [35, 442, 849, 1257];
const PAPER_TOP = 109;
const PAPER_WIDTH = 377;
const PAPER_HEIGHT = 722;
const SCROLL_COUNT = 4;
const SCROLL_BOUNDS = [
  { left: 1.86, width: 22.95 },
  { left: 26.18, width: 23.13 },
  { left: 50.69, width: 22.95 },
  { left: 75.13, width: 23.07 },
];
const SCROLL_TOP = 11.22;
const SCROLL_HEIGHT = 78;

function percent(value, total) {
  return `${(value / total) * 100}%`;
}

export function mountScrolls(game, scrollSheet) {
  const stage = document.createElement('section');
  stage.className = 'scroll-stage is-intro is-closed';
  stage.setAttribute('aria-label', '四幅独立画卷');

  const backdrop = document.createElement('div');
  backdrop.className = 'scroll-backdrop';
  backdrop.style.backgroundImage = `url("${scrollSheet}")`;
  stage.append(backdrop);

  const scrolls = [];
  for (let slot = 0; slot < SCROLL_COUNT; slot += 1) {
    const scroll = document.createElement('section');
    scroll.className = 'scroll';
    scroll.dataset.slot = String(slot);
    scroll.setAttribute('aria-label', `画卷 ${slot + 1}`);
    const bounds = SCROLL_BOUNDS[slot];
    const scrollLeft = (bounds.left / 100) * DESIGN_WIDTH;
    const scrollWidth = (bounds.width / 100) * DESIGN_WIDTH;
    const scrollTop = (SCROLL_TOP / 100) * DESIGN_HEIGHT;
    const scrollHeight = (SCROLL_HEIGHT / 100) * DESIGN_HEIGHT;
    Object.assign(scroll.style, {
      left: `${bounds.left}%`,
      top: `${SCROLL_TOP}%`,
      width: `${bounds.width}%`,
      height: `${SCROLL_HEIGHT}%`,
    });

    const paper = document.createElement('div');
    paper.className = 'paper';
    Object.assign(paper.style, {
      left: percent(PAPER_LEFTS[slot] - scrollLeft, scrollWidth),
      top: percent(PAPER_TOP - scrollTop, scrollHeight),
      width: percent(PAPER_WIDTH, scrollWidth),
      height: percent(PAPER_HEIGHT, scrollHeight),
    });
    scroll.append(paper);
    stage.append(scroll);
    scrolls.push(scroll);
  }

  const covers = new Map();
  [
    { slot: 0, left: 0, right: 419 },
    { slot: 2, left: 841, right: 1252 },
    { slot: 3, left: 1252, right: DESIGN_WIDTH },
  ].forEach(({ slot, left, right }) => {
    const cover = document.createElement('div');
    cover.className = 'scroll-reveal-cover';
    cover.dataset.slot = String(slot);
    Object.assign(cover.style, {
      left: percent(left, DESIGN_WIDTH),
      width: percent(right - left, DESIGN_WIDTH),
    });
    stage.append(cover);
    covers.set(slot, cover);
  });

  game.append(stage);
  scrolls.stage = stage;
  scrolls.backdrop = backdrop;
  scrolls.covers = covers;
  scrolls.artworkById = new Map();
  return scrolls;
}

export function renderScrolls(scrollNodes, state) {
  state.layers.forEach((layer) => {
    let artwork = scrollNodes.artworkById.get(layer.id);
    if (!artwork) {
      artwork = document.createElement('div');
      artwork.className = 'artwork';
      artwork.dataset.layerId = layer.id;
      artwork.setAttribute('aria-label', layer.name);
      if (layer.imageSrc) {
        const image = document.createElement('img');
        image.className = 'topic-image';
        image.src = layer.imageSrc;
        image.alt = layer.name;
        image.draggable = false;
        artwork.append(image);
      }
      scrollNodes.artworkById.set(layer.id, artwork);
    }

    artwork.style.setProperty('--art-color', layer.color);
    artwork.style.transform = `translate(${layer.x}%, ${layer.y}%)`;
    artwork.classList.toggle('is-selected', state.selectedId === layer.id);
    scrollNodes[layer.slot].querySelector('.paper').append(artwork);
  });
}
