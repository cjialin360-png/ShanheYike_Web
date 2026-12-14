import { LOCATION_CONTENT } from './location-content.js';

export const MAP_IMAGE_WIDTH = 1672;
export const MAP_IMAGE_HEIGHT = 941;

const percent = (value, extent) => `${((value / extent) * 100).toFixed(4)}%`;
const hotspot = (x, y, width, height) => ({
  left: percent(x, MAP_IMAGE_WIDTH),
  top: percent(y, MAP_IMAGE_HEIGHT),
  width: percent(width, MAP_IMAGE_WIDTH),
  height: percent(height, MAP_IMAGE_HEIGHT),
});

// Boxes are measured against the supplied 1672 × 941 map, then stored as responsive percentages.
const placeMarks = [
  ['chang-an', '长安', 298, 382, 31, 57],
  ['shuangcha-ling', '双叉岭', 340, 359, 26, 59],
  ['liangjie-shan', '两界山', 376, 356, 27, 59],
  ['shepan-yingchou', '蛇盘山鹰愁涧', 407, 384, 32, 98],
  ['white-tiger-ridge', '白虎岭', 463, 313, 32, 67],
  ['guanyin-chanyuan', '观音禅院', 447, 432, 29, 64],
  ['baoxiang-guo', '宝象国', 541, 356, 29, 59],
  ['heifeng-shan', '黑风山', 414, 486, 30, 60],
  ['fuling-shan', '福陵山', 451, 507, 32, 61],
  ['huangfeng-ling', '黄风岭', 433, 540, 32, 61],
  ['pingding-shan', '平顶山', 570, 279, 37, 69],
  ['wuzhuang-guan', '五庄观', 564, 460, 33, 61],
  ['wuji-guo', '乌鸡国', 633, 352, 34, 59],
  ['liusha-he', '流沙河', 517, 501, 35, 61],
  ['chechi-guo', '车迟国', 726, 290, 35, 74],
  ['jindou-shan', '金兜山', 805, 323, 33, 67],
  ['nv-er-guo', '女儿国', 785, 379, 33, 64],
  ['huoyan-shan', '火焰山', 863, 282, 36, 74],
  ['tongtian-he', '通天河', 709, 448, 36, 78],
  ['jisai-guo', '祭赛国', 933, 312, 35, 64],
  ['xiaoleiyin-si', '小雷音寺', 925, 360, 36, 74],
  ['zhuzi-guo', '朱紫国', 971, 397, 34, 63],
  ['jingji-ling', '荆棘岭', 1007, 317, 35, 64],
  ['pansi-ling', '盘丝岭', 1039, 401, 35, 66],
  ['shituo-ling', '狮驼岭', 965, 449, 37, 80],
  ['fengxian-jun', '凤仙郡', 1081, 354, 34, 65],
  ['yuhua-zhou', '玉华州', 1132, 313, 34, 65],
  ['biqiu-guo', '比丘国', 1060, 448, 34, 67],
  ['wudi-dong', '无底洞', 1088, 512, 35, 69],
  ['jinping-fu', '金平府', 1190, 360, 35, 66],
  ['huanghua-guan', '黄花观', 1120, 412, 37, 69],
  ['yinwu-shan', '隐雾山', 1198, 412, 37, 69],
  ['tianzhu-guo', '天竺国', 1251, 336, 35, 66],
  ['tianfa-guo', '天法国', 1150, 487, 39, 71],
  ['lingyun-du', '凌云渡', 1301, 431, 37, 65],
  ['tongtai-fu', '铜台府', 1330, 360, 37, 67],
  ['ling-shan', '灵山', 1342, 259, 38, 75],
];

export const SIDE_SCROLLS = [
  { id: 'white-tiger-ridge', title: '三打白骨精', angle: -5, peek: 72 },
  { id: 'chechi-guo', title: '斗法车迟国', angle: 3, peek: 61 },
  { id: 'tongtian-he', title: '智渡通天河', angle: -2, peek: 79 },
  { id: 'huoyan-shan', title: '三借芭蕉扇', angle: 5, peek: 65 },
  { id: 'shituo-ling', title: '大战狮驼岭', angle: -4, peek: 74 },
];

const storyEntryIds = new Set([
  'white-tiger-ridge',
  'pingding-shan',
  'chechi-guo',
  'tongtian-he',
  'huoyan-shan',
  'shituo-ling',
]);

export const MAP_LOCATIONS = placeMarks.map(([id, name, x, y, width, height]) => ({
  id,
  name,
  hotspot: hotspot(x, y, width, height),
  chapterText: LOCATION_CONTENT[id]?.chapterText ?? '资料待补',
  environmentText: LOCATION_CONTENT[id]?.environmentText ?? '暂未在已核对的资料中找到此地介绍，待补。',
  charactersText: LOCATION_CONTENT[id]?.charactersText ?? '资料待补',
  storyText: LOCATION_CONTENT[id]?.storyText ?? '原文情节待核对后补充。',
  excerptText: LOCATION_CONTENT[id]?.excerptText ?? '原文摘录待按项目指定底本核对后添加。',
  sourceText: LOCATION_CONTENT[id]?.sourceText ?? '当前资料尚未整理到此地点。',
  sourceUrl: LOCATION_CONTENT[id]?.sourceUrl ?? null,
  sceneImagePath: null,
  characterImagePath: null,
  storyEntry: storyEntryIds.has(id)
    ? { label: '进入剧情交互', available: id === 'white-tiger-ridge' }
    : null,
}));
