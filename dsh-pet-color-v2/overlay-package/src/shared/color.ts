/**
 * 宠物「头发 / 耳朵 / 尾巴」颜色：按颜色选择性换色，而不改动皮肤与服饰。
 *
 * 原理：用 SVG 滤镜先按「蓝毛特征」生成掩膜（B−R 越大越像头发/耳朵/尾巴的蓝），
 * 只在该区域应用 hue-rotate / saturate / brightness；皮肤、眼睛、深色女仆装与白色围裙的
 * B−R 都低于阈值，因此保持原色。阈值与增益是在内置素材上实测调出来的。
 *
 * 纯函数、无 DOM 依赖：浏览器半侧与桌面 Helper（shared-core 构建）共用同一份参数；
 * DOM 注入与参数更新分别在 src/client/pet/color-filter.ts 与 desktop Helper 的 init.js 里。
 *
 * 默认颜色（0 / 100 / 100）是恒等变换，不生成滤镜串——画面与原始素材完全一致。
 * @module dsh-pet/src/shared/color
 */
import type { ColorConfig } from './types.ts';

/** 内置默认颜色：三项都是「不变」，渲染端看到它就不启用滤镜。 */
export const DEFAULT_COLOR: ColorConfig = { hue: 0, saturation: 100, brightness: 100 };

/** 三项的合法区间：宿主校验、设置页校验与渲染侧归一化共用同一份。 */
export const COLOR_RANGE = {
  hue: { min: 0, max: 360 },
  saturation: { min: 0, max: 200 },
  brightness: { min: 20, max: 200 },
} as const;

/** alpha 修正滤镜的 id：与 src/client/pet/css.ts、桌面 Helper 的 index.html 共用同一个 id。 */
export const ALPHA_FIX_FILTER_ID = 'dsh-pet-alpha-fix';

/** 颜色滤镜的 id：浏览器半侧注入的 SVG 与桌面 Helper 的 index.html 共用。 */
export const COLOR_FILTER_ID = 'dsh-pet-color';

/**
 * 蓝毛掩膜参数（在 assets/logo.png 与视频帧的调色板上实测）：
 * mask = clamp((B − R − offset) × gain)。蓝毛的 B−R 中位数约 0.30，深藏青服装约 0.13–0.21，
 * 取 0.22 / 10 能把两者分开，同时保留头发阴影的渐变过渡。
 */
export const COLOR_MASK = { offset: 0.22, gain: 10 } as const;

/** 读取一个子项并校验区间：非有限数或越界都返回 undefined（调用方回退默认值）。 */
function ranged(value: unknown, min: number, max: number): number | undefined {
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
}

/**
 * 整段严格校验：三个子项都必须在且都在区间内才算合法。
 *
 * 与 physics / font 同口径——整段替换，缺一个子键即整段非法（宿主告警后取默认）。
 *
 * @param value - 待校验的配置值。
 * @returns 是否为合法的颜色段。
 */
export function isColorValid(value: unknown): value is ColorConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const c = value as Record<string, unknown>;
  return (
    ranged(c.hue, COLOR_RANGE.hue.min, COLOR_RANGE.hue.max) !== undefined &&
    ranged(c.saturation, COLOR_RANGE.saturation.min, COLOR_RANGE.saturation.max) !== undefined &&
    ranged(c.brightness, COLOR_RANGE.brightness.min, COLOR_RANGE.brightness.max) !== undefined
  );
}

/**
 * 宽松归一化：渲染端用，任何缺失或越界的子项各自回落到默认值。
 *
 * @param value - 成品配置里的 color 段（可能 undefined）。
 * @returns 可直接用于拼滤镜的颜色对象。
 */
export function normalizeColor(value: unknown): ColorConfig {
  const c = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  return {
    hue: ranged(c.hue, COLOR_RANGE.hue.min, COLOR_RANGE.hue.max) ?? DEFAULT_COLOR.hue,
    saturation: ranged(c.saturation, COLOR_RANGE.saturation.min, COLOR_RANGE.saturation.max) ?? DEFAULT_COLOR.saturation,
    brightness: ranged(c.brightness, COLOR_RANGE.brightness.min, COLOR_RANGE.brightness.max) ?? DEFAULT_COLOR.brightness,
  };
}

/**
 * 是否等于默认颜色（恒等变换）。
 *
 * @param value - 成品配置里的 color 段（可能 undefined）。
 * @returns true = 三项都是「不变」，渲染端不应启用滤镜。
 */
export function isDefaultColor(value: unknown): boolean {
  const c = normalizeColor(value);
  return c.hue === 0 && c.saturation === 100 && c.brightness === 100;
}

/** 滤镜参数：直接写进 SVG 节点的字符串值（hueRotate 角度 / saturate 倍数 / brightness 倍数）。 */
export interface ColorFilterParams {
  /** feColorMatrix type="hueRotate" 的 values（度）。 */
  hueRotate: string;
  /** feColorMatrix type="saturate" 的 values（倍数，1 = 不变）。 */
  saturate: string;
  /** feFuncR/G/B 的 slope（倍数，1 = 不变）。 */
  brightness: string;
}

/**
 * 把颜色配置翻译成 SVG 滤镜参数（纯字符串，供 DOM 更新用）。
 *
 * @param value - 成品配置里的 color 段（可能 undefined）。
 * @returns 三个可直接 setAttribute 的值。
 */
export function colorFilterParams(value: unknown): ColorFilterParams {
  const c = normalizeColor(value);
  return {
    hueRotate: String(c.hue),
    saturate: String(c.saturation / 100),
    brightness: String(c.brightness / 100),
  };
}

/** 掩膜矩阵：RGB 清零，alpha = −R + B − offset（feColorMatrix 的 20 个值，行序 R/G/B/A）。 */
export function colorMaskMatrix(): string {
  return '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 1 0 ' + String(-COLOR_MASK.offset);
}

/** 掩膜增益：feFuncA 的 slope。 */
export function colorMaskGain(): string {
  return String(COLOR_MASK.gain);
}

/**
 * 一段完整 SVG 滤镜的 innerHTML（不含外层 `<filter>` 的属性）。
 *
 * 供设置页预览与浏览器半侧注入：`id` 决定子节点 id（`${id}-hue` / `${id}-sat` / `${id}-bright`），
 * 更新参数时按这三组 id 直接 setAttribute。
 *
 * @param id - filter 元素 id（子节点 id 以它加后缀）。
 * @param value - 颜色配置；默认色时写入恒等参数（画面不变）。
 * @returns `<filter>` 内部的 SVG 字符串。
 */
export function colorFilterContent(id: string, value: unknown): string {
  const p = colorFilterParams(value);
  const br = p.brightness;
  return (
    '<feComponentTransfer in="SourceGraphic" result="fixed">' +
    '<feFuncA type="linear" slope="1" intercept="-0.0039215686"/>' +
    '</feComponentTransfer>' +
    '<feColorMatrix id="' + id + '-hue" in="fixed" type="hueRotate" values="' + p.hueRotate + '" result="hue"/>' +
    '<feColorMatrix id="' + id + '-sat" in="hue" type="saturate" values="' + p.saturate + '" result="tint"/>' +
    '<feComponentTransfer id="' + id + '-bright" in="tint" result="tintBright">' +
    '<feFuncR type="linear" slope="' + br + '"/>' +
    '<feFuncG type="linear" slope="' + br + '"/>' +
    '<feFuncB type="linear" slope="' + br + '"/>' +
    '</feComponentTransfer>' +
    '<feColorMatrix in="fixed" type="matrix" values="' + colorMaskMatrix() + '" result="maskRaw"/>' +
    '<feComponentTransfer in="maskRaw" result="mask">' +
    '<feFuncA type="linear" slope="' + colorMaskGain() + '" intercept="0"/>' +
    '</feComponentTransfer>' +
    '<feComponentTransfer in="mask" result="maskInv">' +
    '<feFuncA type="linear" slope="-1" intercept="1"/>' +
    '</feComponentTransfer>' +
    '<feComposite in="fixed" in2="maskInv" operator="in" result="base"/>' +
    '<feComposite in="tintBright" in2="mask" operator="in" result="colored"/>' +
    '<feComposite in="base" in2="colored" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/>'
  );
}

/**
 * 宠物视频元素的 filter 值：默认色返回空串（保留样式表里的 alpha 修正），
 * 否则只引用颜色滤镜——颜色滤镜内部已经做了 alpha 修正，不能再叠一次。
 *
 * @param value - 成品配置里的 color 段（可能 undefined）。
 * @returns 可直接写进 `style.filter` 的串；默认色返回 `''`。
 */
export function petVideoFilterOf(value: unknown): string {
  return isDefaultColor(value) ? '' : 'url(#' + COLOR_FILTER_ID + ')';
}

/**
 * 预览图片的 filter 值：与视频同一套颜色滤镜（图片不需要外面的 alpha 修正）。
 *
 * @param value - 成品配置里的 color 段（可能 undefined）。
 * @returns 可直接写进 `style.filter` 的串；默认色返回 `''`。
 */
export function imageColorFilterOf(value: unknown): string {
  return isDefaultColor(value) ? '' : 'url(#' + COLOR_FILTER_ID + ')';
}
