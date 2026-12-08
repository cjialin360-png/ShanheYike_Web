export function mountScrolls(game) {
  return [...Array(4)].map((_, slot) => {
    const scroll = document.createElement('section');
    scroll.className = 'scroll'; scroll.dataset.slot = slot; scroll.setAttribute('aria-label', `画卷 ${slot + 1}`);
    scroll.innerHTML = '<div class="rod rod-top"></div><div class="paper"></div><div class="rod rod-bottom"></div>';
    game.append(scroll); return scroll;
  });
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
      item.setAttribute('role', 'img'); item.setAttribute('aria-label', layer.name);
    }
    if (state.drag?.artwork === item) continue;
    item.className = `artwork ${layer.type === 'overlay' ? 'artwork-overlay' : ''}${state.selectedId === layer.id ? ' is-selected' : ''}`;
    item.style.setProperty('--art-color', layer.color);
    item.style.transform = `translate(${layer.x}%, ${layer.y}%)`;
    if (item.parentElement !== paper) paper.append(item);
  }
}
