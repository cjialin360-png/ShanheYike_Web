import whiteTigerRidge from './assets/white-tiger-ridge.png';

export const SCROLL_COUNT = 4;
export const LAYER_DEFINITIONS = [
  { id: 'white-tiger-ridge', name: '白虎岭画布', type: 'ordinary', color: '#f5eddb', imageSrc: whiteTigerRidge, initialSlot: 0 },
  { id: 'canvas-2', name: '画布二', type: 'ordinary', color: '#f5eddb', initialSlot: 1 },
  { id: 'canvas-3', name: '画布三', type: 'ordinary', color: '#f5eddb', initialSlot: 2 },
  { id: 'canvas-4', name: '画布四', type: 'ordinary', color: '#f5eddb', initialSlot: 3 },
];
export function createInitialState() {
  return { layers: LAYER_DEFINITIONS.map((layer) => ({ ...layer, slot: layer.initialSlot, x: 0, y: 0 })), selectedId: null, drag: null };
}
export function resetState(state) { Object.assign(state, createInitialState()); }
