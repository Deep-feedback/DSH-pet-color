/**
 * 颜色模块单测：恒等判断、滤镜参数、掩膜矩阵与滤镜内容。
 * 运行：node --experimental-strip-types src/shared/color.test.ts
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALPHA_FIX_FILTER_ID,
  COLOR_FILTER_ID,
  COLOR_MASK,
  COLOR_RANGE,
  DEFAULT_COLOR,
  colorFilterContent,
  colorFilterParams,
  colorMaskGain,
  colorMaskMatrix,
  imageColorFilterOf,
  isColorValid,
  isDefaultColor,
  normalizeColor,
  petVideoFilterOf,
} from './color.ts';

test('DEFAULT_COLOR 是恒等变换', () => {
  assert.deepEqual(DEFAULT_COLOR, { hue: 0, saturation: 100, brightness: 100 });
  assert.equal(isDefaultColor(undefined), true);
  assert.equal(isDefaultColor(DEFAULT_COLOR), true);
  assert.equal(isDefaultColor({ hue: 0, saturation: 100, brightness: 100 }), true);
});

test('isDefaultColor：任一项变化即非默认', () => {
  assert.equal(isDefaultColor({ hue: 1, saturation: 100, brightness: 100 }), false);
  assert.equal(isDefaultColor({ hue: 0, saturation: 0, brightness: 100 }), false);
  assert.equal(isDefaultColor({ hue: 0, saturation: 100, brightness: 90 }), false);
});

test('isColorValid：整段严格校验', () => {
  assert.equal(isColorValid({ hue: 0, saturation: 100, brightness: 100 }), true);
  assert.equal(isColorValid({ hue: 360, saturation: 200, brightness: 20 }), true);
  assert.equal(isColorValid({ hue: 0, saturation: 100 }), false);
  assert.equal(isColorValid({ hue: 361, saturation: 100, brightness: 100 }), false);
  assert.equal(isColorValid({ hue: 0, saturation: 201, brightness: 100 }), false);
  assert.equal(isColorValid({ hue: 0, saturation: 100, brightness: 19 }), false);
  assert.equal(isColorValid(null), false);
  assert.equal(isColorValid([]), false);
});

test('normalizeColor：缺失/越界各自回落默认', () => {
  assert.deepEqual(normalizeColor(undefined), DEFAULT_COLOR);
  assert.deepEqual(normalizeColor({ hue: 120 }), { hue: 120, saturation: 100, brightness: 100 });
  assert.deepEqual(normalizeColor({ hue: 999, saturation: -5, brightness: 0 }), DEFAULT_COLOR);
});

test('colorFilterParams：转成 SVG 属性字符串', () => {
  assert.deepEqual(colorFilterParams({ hue: 120, saturation: 150, brightness: 80 }), {
    hueRotate: '120',
    saturate: '1.5',
    brightness: '0.8',
  });
  assert.deepEqual(colorFilterParams(undefined), { hueRotate: '0', saturate: '1', brightness: '1' });
});

test('掩膜矩阵与增益来自 COLOR_MASK', () => {
  assert.equal(COLOR_MASK.offset, 0.22);
  assert.equal(COLOR_MASK.gain, 10);
  assert.equal(colorMaskMatrix(), '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 1 0 -0.22');
  assert.equal(colorMaskGain(), '10');
});

test('petVideoFilterOf / imageColorFilterOf：默认空串，非默认引用颜色滤镜', () => {
  assert.equal(petVideoFilterOf(undefined), '');
  assert.equal(petVideoFilterOf(DEFAULT_COLOR), '');
  assert.equal(petVideoFilterOf({ hue: 120, saturation: 100, brightness: 100 }), 'url(#' + COLOR_FILTER_ID + ')');
  assert.equal(imageColorFilterOf(undefined), '');
  assert.equal(imageColorFilterOf({ hue: 0, saturation: 0, brightness: 100 }), 'url(#' + COLOR_FILTER_ID + ')');
});

test('colorFilterContent：含 sRGB 无关的完整节点链、id 三件套与参数值', () => {
  const content = colorFilterContent('dsh-test', { hue: 90, saturation: 120, brightness: 110 });
  for (const part of [
    'feComponentTransfer',
    'feColorMatrix',
    'feComposite',
    'id="dsh-test-hue"',
    'id="dsh-test-sat"',
    'id="dsh-test-bright"',
    'type="hueRotate" values="90"',
    'type="saturate" values="1.2"',
    'slope="1.1"',
    'operator="arithmetic"',
    '-1 0 1 0 -0.22',
    'slope="10"',
  ]) {
    assert.ok(content.includes(part), '缺少片段: ' + part);
  }
});

test('COLOR_RANGE 与校验边界一致', () => {
  assert.deepEqual(COLOR_RANGE.hue, { min: 0, max: 360 });
  assert.deepEqual(COLOR_RANGE.saturation, { min: 0, max: 200 });
  assert.deepEqual(COLOR_RANGE.brightness, { min: 20, max: 200 });
});
