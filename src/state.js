export const SCROLL_COUNT = 4;
export const LAYER_DEFINITIONS = [
  { id: 'red', name: '浅红色画面', type: 'ordinary', color: '#efd0ca', initialSlot: 0 },
  { id: 'green', name: '浅绿色画面', type: 'ordinary', color: '#d5e8d6', initialSlot: 1 },
  { id: 'violet', name: '浅紫色画面', type: 'overlay', color: '#dfd5ef', initialSlot: 2 },
];
export function createInitialState() {
  return { layers: LAYER_DEFINITIONS.map((layer) => ({ ...layer, slot: layer.initialSlot, x: 0, y: 0 })), selectedId: null, drag: null };
}
export function resetState(state) { Object.assign(state, createInitialState()); }
