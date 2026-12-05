# feat: 桌宠颜色（只换头发 / 耳朵 / 尾巴）

## 这个 PR 做了什么

给设置页新增「桌宠颜色」卡片：可单独调节**头发、耳朵、尾巴**的颜色，**皮肤、眼睛与女仆装保持原色**。

- 8 个预设色板（原色 / 樱粉 / 薄荷 / 琥珀 / 紫罗兰 / 珊瑚 / 冰青 / 灰度）+ 色相/饱和度/亮度三个滑杆 + 实时预览 + 恢复原色；
- 配置持久化到 `main-config.jsonc` 顶层的 `color` 段（与 `physics` / `font` 同属“全局默认，种类文件可覆盖”）；默认 `{ hue: 0, saturation: 100, brightness: 100 }` 为恒等变换，画面与原始素材完全一致；
- 网页 overlay 与桌面 Electron Helper 两端生效；保存后 Helper 重启应用新颜色。

## 为什么不是整只 hue-rotate

整只滤镜会把皮肤与女仆装一起染色。这里用 **SVG 滤镜 + 按色掩膜**：

1. 掩膜 `mask = clamp((B − R − 0.22) × 10, 0, 1)`（sRGB）：蓝毛 B−R 中位数约 0.30，深藏青衣服约 0.13–0.21，白围裙 / 皮肤 / 眼睛更低 → 只选中蓝毛区域；
2. 换色层 `hueRotate → saturate → brightness`；
3. `final = 原图 × (1 − mask) + 换色层 × mask`，alpha 保持不变。

掩膜参数集中在 `src/shared/color.ts` 的 `COLOR_MASK`，便于换素材时调整。

## 主要改动

- 共享：新增 `src/shared/color.ts`（颜色归一化/校验/滤镜参数/掩膜矩阵/滤镜内容）、`src/shared/color.test.ts`；`shared/types.ts`、`shared/config.ts`、`shared/index.ts`；
- 宿主配置：`host/config/{constants,validate,save}.ts`（`color` 校验、白名单、`GLOBAL_DEFAULT_KEYS`）、`assets/config.jsonc`（默认段与注释）、`host/config.test.ts`（+5 条 color 用例）；
- 设置页：新增 `client/settings/color-card.ts`；`settings.ts` 接线；`settings/css.ts` 样式；`settings/config/{read,http,validate-form,write-flow}.ts`；8 个 locale 各 +20 键；两个测试夹具补 color；
- 渲染：新增 `client/pet/color-filter.ts`（SVG 滤镜注入/参数更新）；`client/pet/card/{view,runtime}.ts`；桌面 Helper `runtime/electron-helper/index.html`（滤镜定义）与 `sprite/init.js`（应用/更新参数）；
- 素材：新增 `assets/pic/color-preview.png`（透明背景角色图，供设置页预览与色板）。

## 测试

- `src/shared/color.test.ts` 9/9；
- 受影响 9 个测试文件 212 条用例全绿（host config 153 条、settings config 4 个文件、locales、css、shared/config）；
- 掩膜数学用精确 SVG 管线复算：皮肤 / 白围裙 / 深藏青 / 眼睛 mask 全 0，头发样本 mask 0.94–1.00；默认参数恒等；
- 桌面 Helper：静态滤镜定义与代码生成逐字符一致；stub DOM 验证只有非默认色才设 filter/改参数。

## 兼容性

- 配置字段新增但向后兼容：旧配置没有 `color` → 取默认（不变色），不告警；
- 已在 DSH `0.2.1-rc.3` / `0.2.2-alpha.2` / `0.2.2-rc.1` 的现有运行环境上验证（与 0.4.6 的 `dsh.compatibility.dshReleases` 一致）；
- 无新增运行时依赖。

## 已知限制

- 掩膜按“蓝毛=B−R 高”设计，对当前内置蓝毛角色最准；其它配色的自定义宠物可能只选中部分区域，可调 `COLOR_MASK`；
- 视频压缩会让边缘像素轻微波动，边界是渐变过渡（预期）；
- 保存会触发桌面 Helper 重启（插件既有行为）。
