# DSH-pet-color
To modify the color of the DSH pet,修改大肥鱼的颜色
# dsh-pet 桌宠颜色功能 v2（只换头发 / 耳朵 / 尾巴）

给 **dsh-pet** 增加的「修改宠物颜色」功能：**只改变头发、耳朵、尾巴的颜色，皮肤、眼睛与女仆装保持原色**。

> 本包基于 **dsh-pet@0.4.4**（当前本机安装版本）构建并验证；同时提供可直接提交到 GitHub 仓库的源码补丁与 PR 材料。

## 功能

设置页 →「桌宠配置」→「桌宠颜色」：

- 实时预览：透明背景角色图，只把头发 / 耳朵 / 尾巴按当前颜色换色；
- 8 个预设色板：原色 / 樱粉 / 薄荷 / 琥珀 / 紫罗兰 / 珊瑚 / 冰青 / 灰度；
- 三个滑杆：色相 0–360°、饱和度 0–200%、亮度 20–200%；
- 恢复原色；
- 保存后写入用户配置，桌面 Helper 重启后宠物变色。

效果示意：`media/color-feature-preview.png`（左：原色；右：色相 +120° 后的头发/耳朵/尾巴，皮肤与衣服不变）。

## 原理

SVG 滤镜 + 按色掩膜（不是整只 `hue-rotate`）：

1. 掩膜 `mask = clamp((B − R − 0.22) × 10, 0, 1)`（sRGB）；
2. 换色层：`hueRotate → saturate → brightness`；
3. 合成 `原图 × (1 − mask) + 换色层 × mask`，alpha 不变；
4. 默认色（0 / 100 / 100）是恒等变换 → 不启用滤镜，画面与原始素材一致。

蓝毛 B−R 中位数约 0.30，深藏青衣服约 0.13–0.21，白围裙 / 皮肤 / 眼睛更低 → 只有蓝毛区域被选中。阈值集中在 `src/shared/color.ts` 的 `COLOR_MASK`，可按新素材调整。

## 包内结构

```
README.md                       本文件
UPLOAD-TO-GITHUB.md             发布到 GitHub / 社区的完整步骤（先看这个）
PR-BODY.md                      PR 正文（可直接粘贴）
COMMIT-MESSAGE.txt              建议的 commit message
RELEASE-NOTES-v0.4.7.md         建议的 Release Notes
INSTALL.md                      在当前安装的 0.4.4 上安装 / 回滚
FILE-LIST.md                    改动文件清单
install.ps1 / rollback.ps1      Windows 一键安装 / 回滚（针对已安装的 0.4.4 插件包）
overlay-package/                改动后的完整文件（路径 = 插件包根）
backup-original/                0.4.4 原始文件（回滚用）
patch/
  dsh-pet-color-v2-source.patch 源码级统一 diff（路径前缀 dsh-pet/，给仓库 PR 用）
  dsh-pet-color-v2-built-0.4.4.patch 构建产物 diff（仅 0.4.4 直接替换用，不要提交到仓库）
verify/VERIFY-REPORT-v2.md      独立验证报告
media/color-feature-preview.png 效果对比图
optional/market-listing.yml     社区插件目录条目（awesome-dsh-plugin 格式，可选）
```

## 安装（当前机器 / 0.4.4）

见 `INSTALL.md`，或直接：

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1
```

然后刷新 DSH 页面 → 设置 → 桌宠配置 → 桌宠颜色 → 选色 → 保存。
（v2 只改客户端与桌面 Helper 资源，宿主字段沿用已应用的配置层；若刷新后仍是旧卡片，重启一次 DSH。）

回滚：

```powershell
powershell -ExecutionPolicy Bypass -File rollback.ps1
```

## 验证

- 新增 `src/shared/color.test.ts` 9/9；受影响 9 个测试文件 212 条用例全绿；
- 独立验证：200 个测试文件对比基线新增失败 0；掩膜数学与浏览器 SVG 语义逐项一致；产物与源码 token 级一致；
- 详情：`verify/VERIFY-REPORT-v2.md`。

## 限制

- 掩膜基于「蓝毛 = B−R 高」，对内置蓝毛角色最准；换其它配色宠物皮肤时可能只选中部分区域（可调 `COLOR_MASK`）。
- 视频压缩让个别边缘像素颜色波动，边界是渐变过渡（预期）。
- 保存会触发宿主重启桌面 Helper（插件既有行为）。
