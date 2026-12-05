/**
 * 颜色滤镜的 DOM 侧：把 `shared/color` 生成的 SVG 滤镜注入当前文档，并按配置更新参数。
 *
 * 页面里只保留一个容器 `<svg data-dsh-pet-color-filter>`：
 *   - 主滤镜 `dsh-pet-color`：跟随宠物配置（共享色）实时更新；
 *   - 预设滤镜 `dsh-pet-color-preset-<n>`：设置页色板缩略图用，参数固定、只建一次。
 * 必须始终成立：滤镜定义与使用它的元素在同一文档里；重复调用不会产生第二份定义。
 *
 * @module dsh-pet/src/client/pet/color-filter
 */
import { COLOR_FILTER_ID, colorFilterContent, colorFilterParams } from '../../shared/color.ts';
import type { ColorConfig } from '../../shared/types.ts';

/** 容器标记属性：按它找已注入的 SVG。 */
const CONTAINER_ATTR = 'data-dsh-pet-color-filter';

/** 预设滤镜 id 前缀。 */
const PRESET_ID_PREFIX = COLOR_FILTER_ID + '-preset-';

/** 已创建的预设滤镜 id 集合（同一文档内去重）。 */
const createdPresets = new Set<string>();

/** 找容器；没有就建一个（绝对定位、不参与宿主排版）。 */
function ensureContainer(): SVGSVGElement {
  const existing = document.querySelector('svg[' + CONTAINER_ATTR + ']');
  if (existing instanceof SVGSVGElement) return existing;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute(CONTAINER_ATTR, '');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  const defs = document.createElementNS(NS, 'defs');
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return svg;
}

/** 建一个滤镜（同一个 id 只建一次），内容由 shared/color 的纯函数生成。 */
function ensureFilter(id: string, value: unknown): void {
  if (document.getElementById(id)) return;
  const svg = ensureContainer();
  const defs = svg.querySelector('defs');
  if (!(defs instanceof SVGDefsElement)) return;
  const NS = 'http://www.w3.org/2000/svg';
  const filter = document.createElementNS(NS, 'filter');
  filter.setAttribute('id', id);
  // SVG 滤镜默认在 linearRGB 空间计算，与 CSS hue-rotate 的 sRGB 口径不同；这里必须钉死 sRGB。
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  filter.setAttribute('x', '-10%');
  filter.setAttribute('y', '-10%');
  filter.setAttribute('width', '120%');
  filter.setAttribute('height', '120%');
  filter.innerHTML = colorFilterContent(id, value);
  defs.appendChild(filter);
}

/**
 * 注入 / 更新主颜色滤镜（跟随宠物配置）。
 *
 * 每次渲染都可调用：首次建定义，之后只改 hueRotate / saturate / brightness 三个节点的值。
 *
 * @param value - 成品配置里的 color 段。
 */
export function ensureColorFilter(value: unknown): void {
  if (typeof document === 'undefined') return;
  ensureFilter(COLOR_FILTER_ID, value);
  const params = colorFilterParams(value);
  const hue = document.getElementById(COLOR_FILTER_ID + '-hue');
  if (hue) hue.setAttribute('values', params.hueRotate);
  const sat = document.getElementById(COLOR_FILTER_ID + '-sat');
  if (sat) sat.setAttribute('values', params.saturate);
  const bright = document.getElementById(COLOR_FILTER_ID + '-bright');
  if (bright) {
    for (const fn of Array.from(bright.children)) fn.setAttribute('slope', params.brightness);
  }
}

/**
 * 取一个预设色板缩略图用的滤镜 url（首次调用时建定义）。
 *
 * @param index - 预设序号（0 起），同一序号复用同一个滤镜。
 * @param value - 该预设的颜色。
 * @returns 形如 `url(#dsh-pet-color-preset-0)` 的 CSS filter 值。
 */
export function presetFilterUrl(index: number, value: ColorConfig): string {
  if (typeof document === 'undefined') return '';
  const id = PRESET_ID_PREFIX + index;
  if (!createdPresets.has(id)) {
    ensureFilter(id, value);
    createdPresets.add(id);
  }
  return 'url(#' + id + ')';
}
