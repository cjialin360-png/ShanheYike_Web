const SNAP_THRESHOLD = 0.32;
export function startDrag(state, id, event, scrolls) {
  const layer = state.layers.find((item) => item.id === id);
  const paper = scrolls[layer.slot].querySelector('.paper');
  const paperRect = paper.getBoundingClientRect();
  const artwork = event.target.closest('.artwork');
  const rect = artwork.getBoundingClientRect();
  state.drag = { id, from: layer.slot, originX: layer.x, originY: layer.y,
    offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top,
    lastX: event.clientX, lastY: event.clientY, artwork };
  artwork.classList.add('is-dragging');
  Object.assign(artwork.style, { position: 'fixed', inset: 'auto', width: `${rect.width}px`, height: `${rect.height}px`, left: `${rect.left}px`, top: `${rect.top}px`, transform: 'none' });
  document.body.append(artwork); // Reparent this exact node; never create a drag duplicate.
}
export function updateDrag(state, event) {
  if (!state.drag) return false;
  const drag = state.drag;
  drag.artwork.style.left = `${event.clientX - drag.offsetX}px`;
  drag.artwork.style.top = `${event.clientY - drag.offsetY}px`;
  drag.lastX = event.clientX; drag.lastY = event.clientY;
  return true;
}
export function finishDrag(state, scrolls, cancel = false) {
  if (!state.drag) return false;
  const drag = state.drag; const layer = state.layers.find((item) => item.id === drag.id);
  let target = drag.from;
  if (!cancel) {
    const nearest = scrolls.map((node, slot) => ({ slot, rect: node.getBoundingClientRect() }))
      .sort((a, b) => Math.abs((a.rect.left + a.rect.right) / 2 - drag.lastX) - Math.abs((b.rect.left + b.rect.right) / 2 - drag.lastX))[0];
    if (nearest && Math.abs((nearest.rect.left + nearest.rect.right) / 2 - drag.lastX) <= nearest.rect.width * SNAP_THRESHOLD) target = nearest.slot;
  }
  if (target === drag.from) { layer.x = drag.originX; layer.y = drag.originY; }
  else {
    layer.x = 0; layer.y = 0;
    const occupants = state.layers.filter((item) => item.slot === target && item.id !== layer.id);
    if (layer.type === 'ordinary') {
      const displaced = occupants.find((item) => item.type === 'ordinary');
      if (displaced) displaced.slot = drag.from;
    }
  }
  layer.slot = target;
  const artwork = drag.artwork;
  artwork.classList.remove('is-dragging');
  Object.assign(artwork.style, { position: '', inset: '', width: '', height: '', left: '', top: '', transform: '' });
  scrolls[target].querySelector('.paper').append(artwork);
  state.drag = null;
  return true;
}
