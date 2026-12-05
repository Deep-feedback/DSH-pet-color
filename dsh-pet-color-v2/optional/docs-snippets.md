# 可选的文档片段（供仓库根 README / FEATURES.md / CONFIG.md 使用）

本包只改代码与配置，不改仓库根文档。若要让社区看到这个功能，建议在下面几处补一小段（按仓库现有风格插入即可）。

## 1. 仓库根 `README.md`（功能列表里）

中文：

```markdown
- 🎨 **桌宠颜色**：只换头发 / 耳朵 / 尾巴的颜色（色相 / 饱和度 / 亮度 + 8 个预设 + 实时预览），皮肤与女仆装保持原色。
```

English（若有英文段落）：

```markdown
- 🎨 **Pet color**: recolors only the hair, ears and tail (hue / saturation / brightness, 8 presets, live preview) while the skin and maid outfit keep their original colors.
```

## 2. 仓库根 `FEATURES.md`（新增一节）

```markdown
## 桌宠颜色（只换头发 / 耳朵 / 尾巴）

设置 → 桌宠配置 → 桌宠颜色：

- 8 个预设色板：原色 / 樱粉 / 薄荷 / 琥珀 / 紫罗兰 / 珊瑚 / 冰青 / 灰度；
- 色相 0–360°、饱和度 0–200%、亮度 20–200%，只作用于头发 / 耳朵 / 尾巴；
- 实时预览 + 恢复原色；保存后写入用户配置，桌面模式由宿主重启 Helper 生效。

实现：SVG 滤镜 + 按色掩膜（`mask = clamp((B − R − 0.22) × 10)`），而不是整只 hue-rotate，
所以皮肤、眼睛、女仆装不会被染色；默认色为恒等变换，画面与原始素材一致。
掩膜参数见 `src/shared/color.ts` 的 `COLOR_MASK`，换素材时可调。
```

## 3. 仓库根 `CONFIG.md`（全局默认字段表里）

```markdown
### `color`（全局默认，种类文件顶层可覆盖）

| 字段 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `hue` | number | `0` | 头发/耳朵/尾巴的色相旋转角度，0–360；0 = 原色 |
| `saturation` | number | `100` | 饱和度百分比，0–200；100 = 不变，0 = 完全灰度 |
| `brightness` | number | `100` | 亮度百分比，20–200；100 = 不变 |

整段替换（与 `physics` / `font` 同）：三个子键必须写全，缺子键/越界即整段非法 → 告警并取默认。
只作用于头发 / 耳朵 / 尾巴；皮肤、眼睛与服饰保持原色。默认值不启用滤镜。
```

## 4. 发布 Release 时

Release Notes 直接用本包 `RELEASE-NOTES-v0.4.7.md`；效果图可用本包 `media/color-feature-preview.png`。
