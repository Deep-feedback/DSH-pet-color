/**
 * 桌宠颜色卡（全局默认）：一张实时预览 + 8 个预设色板 + 色相 / 饱和度 / 亮度三个滑杆 + 「恢复原色」。
 * 只改本地状态，随「保存」整包写入用户配置。
 *
 * 预览与色板复用宠物渲染那套「只换头发 / 耳朵 / 尾巴」的 SVG 掩膜滤镜（shared/color +
 * client/pet/color-filter）：颜色只作用于蓝毛区域，皮肤、眼睛与服饰保持原色；默认色是恒等变换，
 * 不启用滤镜。渲染时调 `ensureColorFilter` 幂等地注入主滤镜并更新三个参数。
 * @module dsh-pet/src/client/settings/color-card
 */
import type { ChangeEvent, FunctionComponent } from 'react';
import { COLOR_RANGE, DEFAULT_COLOR, imageColorFilterOf } from '../../shared/color.ts';
import { ROUTE_PATH } from '../../shared/constants.ts';
import type { ColorConfig } from '../../shared/types.ts';
import { ensureColorFilter, presetFilterUrl } from '../pet/color-filter.ts';
import type { SettingsRuntime } from './runtime.ts';
import { makeUiKit } from './ui.ts';

/** 颜色卡的输入。 */
export interface ColorCardProps {
  /** 保存中或配置未就绪时禁用全部控件。 */
  busy: boolean;
  /** 当前颜色（色相 / 饱和度 / 亮度）。 */
  color: ColorConfig;
  /** 改颜色的若干字段。 */
  onChange: (patch: Partial<ColorConfig>) => void;
}

/** 一个预设色板：文案键 + 该预设的三项值。 */
interface ColorPreset {
  /** 文案键（键集真源在 locales/zh.ts）。 */
  readonly labelKey: string;
  /** 该预设对应的颜色值。 */
  readonly color: ColorConfig;
}

/** 预设顺序即色板顺序：第一个是原色（= 默认值），最后一个是灰度。 */
const COLOR_PRESETS: readonly ColorPreset[] = [
  { labelKey: 'colorPresetOriginal', color: { ...DEFAULT_COLOR } },
  { labelKey: 'colorPresetSakura', color: { hue: 120, saturation: 100, brightness: 100 } },
  { labelKey: 'colorPresetMint', color: { hue: 270, saturation: 100, brightness: 100 } },
  { labelKey: 'colorPresetAmber', color: { hue: 195, saturation: 100, brightness: 100 } },
  { labelKey: 'colorPresetViolet', color: { hue: 60, saturation: 100, brightness: 100 } },
  { labelKey: 'colorPresetCoral', color: { hue: 150, saturation: 100, brightness: 100 } },
  { labelKey: 'colorPresetIce', color: { hue: 330, saturation: 100, brightness: 100 } },
  { labelKey: 'colorPresetMono', color: { hue: 0, saturation: 0, brightness: 100 } },
];

/**
 * 预览与色板共用的角色图：透明背景，正好把头发 / 耳朵 / 尾巴露出来。
 * 走宿主的 `/pic/<file>` 路由（包内 assets/pic）；不带 root / 版本参数，换图靠插件版本。
 */
const PREVIEW_SRC = ROUTE_PATH + '/pic/color-preview.png';

/** 三项完全相等才算选中该预设（不做近似，预设本身就是精确值）。 */
const sameColor = (a: ColorConfig, b: ColorConfig): boolean =>
  a.hue === b.hue && a.saturation === b.saturation && a.brightness === b.brightness;

/**
 * 造颜色卡。
 *
 * @param rt - 注入的 react 能力与翻译函数。
 * @returns 卡片组件。
 */
export function makeColorCard(rt: SettingsRuntime): FunctionComponent<ColorCardProps> {
  const { h, t } = rt;
  const { cardHead, q } = makeUiKit({ h, t });

  return function ColorCard(props: ColorCardProps) {
    const { busy, color } = props;

    // 主滤镜定义与参数跟随当前颜色：幂等，默认色也调（写入恒等参数，画面不变）。
    ensureColorFilter(color);

    /** 滑杆回调：按字段逐个写，避免用计算属性拼出 `Partial<ColorConfig>` 的宽类型。 */
    const commitRange = (key: 'hue' | 'saturation' | 'brightness', value: number): void => {
      if (key === 'hue') props.onChange({ hue: value });
      else if (key === 'saturation') props.onChange({ saturation: value });
      else props.onChange({ brightness: value });
    };

    /** 一个滑杆：上方是「标签 + 问号 + 当前值」，下方是 range 本体。 */
    const rangeRow = (
      labelKey: string,
      hintKey: string,
      key: 'hue' | 'saturation' | 'brightness',
      unit: string,
    ): ReturnType<typeof h> => {
      const range = COLOR_RANGE[key];
      return h('div', {
        className: 'dsh-pet-cfg__rangeRow',
        children: [
          h('div', {
            key: 'head',
            className: 'dsh-pet-cfg__rangeHead',
            children: [
              h('span', {
                key: 'label',
                className: 'dsh-pet-cfg__flabel',
                children: [t(labelKey), q(t(hintKey))],
              }),
              h('span', {
                key: 'val',
                className: 'dsh-pet-cfg__rangeVal',
                children: String(color[key]) + unit,
              }),
            ],
          }),
          h('input', {
            key: 'range',
            type: 'range',
            className: 'dsh-pet-cfg__range',
            min: String(range.min),
            max: String(range.max),
            step: '1',
            value: color[key],
            disabled: busy,
            'aria-label': t(labelKey),
            onChange: (e: ChangeEvent<HTMLInputElement>) => commitRange(key, Number(e.target.value)),
          }),
        ],
      });
    };

    return h('div', {
      className: 'dsh-pet-cfg__card',
      children: [
        cardHead(t('colorTitle'), t('colorHint')),
        h('div', {
          className: 'dsh-pet-cfg__colorRow',
          children: [
            // 左列：预览图。滤镜只引用颜色滤镜（图片不需要视频那层 alpha 修正）。
            h('div', {
              key: 'preview',
              className: 'dsh-pet-cfg__colorPreview',
              children: [
                h('span', { key: 'label', className: 'dsh-pet-cfg__flabel', children: t('colorPreview') }),
                h('img', {
                  key: 'img',
                  className: 'dsh-pet-cfg__colorPreviewImg',
                  src: PREVIEW_SRC,
                  alt: t('colorPreview'),
                  style: { filter: imageColorFilterOf(color) },
                  draggable: false,
                }),
              ],
            }),
            // 右列：预设色板、三个滑杆与恢复按钮。
            h('div', {
              key: 'panel',
              className: 'dsh-pet-cfg__colorPanel',
              children: [
                h('div', {
                  key: 'preset',
                  className: 'dsh-pet-cfg__field',
                  children: [
                    h('span', {
                      key: 'label',
                      className: 'dsh-pet-cfg__flabel',
                      children: t('colorPreset'),
                    }),
                    h('div', {
                      key: 'swatches',
                      className: 'dsh-pet-cfg__swatches',
                      children: COLOR_PRESETS.map((preset, index) => {
                        const active = sameColor(color, preset.color);
                        return h('button', {
                          key: preset.labelKey,
                          type: 'button',
                          className: 'dsh-pet-cfg__swatch' + (active ? ' is-active' : ''),
                          title: t(preset.labelKey),
                          'aria-label': t(preset.labelKey),
                          'aria-pressed': active,
                          disabled: busy,
                          onClick: () => props.onChange({ ...preset.color }),
                          children: h('img', {
                            key: 'img',
                            className: 'dsh-pet-cfg__swatchImg',
                            src: PREVIEW_SRC,
                            alt: '',
                            'aria-hidden': 'true',
                            draggable: false,
                            // 每个色板一个静态滤镜（只建一次），不随主滤镜变化。
                            style: { filter: presetFilterUrl(index, preset.color) },
                          }),
                        });
                      }),
                    }),
                  ],
                }),
                rangeRow('colorHue', 'colorHueHint', 'hue', '°'),
                rangeRow('colorSaturation', 'colorSaturationHint', 'saturation', '%'),
                rangeRow('colorBrightness', 'colorBrightnessHint', 'brightness', '%'),
                h('div', {
                  key: 'actions',
                  className: 'dsh-pet-cfg__colorActions',
                  children: h('button', {
                    key: 'reset',
                    type: 'button',
                    className: 'dsh-pet-cfg__btn is-sm',
                    disabled: busy,
                    onClick: () => props.onChange({ ...DEFAULT_COLOR }),
                    children: t('colorReset'),
                  }),
                }),
              ],
            }),
          ],
        }),
      ],
    });
  };
}
