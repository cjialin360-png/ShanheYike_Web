// Outlines from Zhi Mang Xing (钟齐志莽行书), normalized for the brush masks.
// https://github.com/google/fonts/tree/main/ofl/zhimangxing — public/zhi-mang-xing-OFL.txt
import { writeInkTitle } from './ink-title.js';
import glyphs from './assets/opening-glyphs.json';

// Preserve the original right-to-left columns and writing time of each character.
// Each brush guide uses [duration in ms, width, path] in the glyph's 100-unit square.
const lettering = [
  ['山', 866, 110, [
    [195, 17, 'M40 17 Q49 22 49 35 L47 49 Q41 50 48 58'],
    [235, 21, 'M27 46 Q30 57 16 73 Q34 68 52 62 T77 61'],
    [154, 16, 'M77 38 Q90 49 82 62 L80 69'],
  ]],
  ['河', 866, 453, [
    [78, 12, 'M14 10 Q25 18 15 26'],
    [94, 14, 'M13 37 Q18 43 15 58 L13 78 L16 85'],
    [100, 7, 'M16 66 Q20 56 27 43'],
    [130, 14, 'M31 26 Q42 28 79 13 L90 15'],
    [96, 15, 'M65 19 Q49 28 41 47 L40 55'],
    [165, 13, 'M38 53 L55 46 L52 60 L68 32'],
    [172, 13, 'M68 32 Q75 31 73 40 L70 84 Q68 90 51 83'],
  ], 180],
  ['异', 134, 110, [
    [121, 15, 'M31 19 L51 5 Q64 4 54 20'],
    [85, 14, 'M54 20 Q49 21 40 27'],
    [168, 13, 'M32 19 Q39 24 34 40 L35 46 L68 32 L24 68'],
    [133, 10, 'M11 73 L18 74 Q68 46 88 52'],
    [126, 13, 'M40 55 Q52 59 34 89'],
    [144, 11, 'M60 41 Q69 42 66 57 L65 98'],
  ]],
  ['客', 134, 453, [
    [72, 14, 'M47 3 Q52 12 44 17'],
    [73, 11, 'M24 24 Q18 33 20 45'],
    [135, 11, 'M33 26 Q55 10 79 15 Q93 19 63 29'],
    [90, 13, 'M54 19 Q53 27 36 46'],
    [171, 11, 'M36 43 Q63 27 55 43 Q36 75 20 78'],
    [147, 12, 'M22 78 Q0 77 29 62 Q43 55 72 49 L89 48'],
    [76, 11, 'M37 69 Q41 77 40 86 L47 90'],
    [133, 16, 'M46 72 Q50 75 73 65 Q76 71 53 88'],
    [90, 15, 'M48 95 Q59 88 73 86'],
  ]],
];

export function writeOpeningTitle(stage) {
  return writeInkTitle(stage, {
    className: 'opening-title', viewBox: '0 0 1000 563', label: '山河异客',
    scale: 1.4, lettering, glyphs,
  });
}
