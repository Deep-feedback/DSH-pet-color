# dsh-pet v0.4.7

## 📦 安装 / 更新

```bash
dsh plugin --profile web add dsh-pet@0.4.7
```

> 显式指定版本安装，避免本地缓存命中旧版。桌面端把 `--profile web` 换成 `--profile desktop`。
> 不想装 DSH 也能用：Release 附件里的 `dsh-pet-win-x64.zip` 解压双击即可运行（Windows x64）。

## ✨ 新增

### 桌宠颜色：只换头发 / 耳朵 / 尾巴

设置页 →「桌宠配置」→「桌宠颜色」：

- **只改头发、耳朵、尾巴的颜色**，皮肤、眼睛与女仆装保持原色；
- 8 个预设色板（原色 / 樱粉 / 薄荷 / 琥珀 / 紫罗兰 / 珊瑚 / 冰青 / 灰度）+ 色相 / 饱和度 / 亮度三个滑杆 + 实时预览 + 恢复原色；
- 默认（0 / 100 / 100）为恒等变换，画面与原始素材完全一致；配置写在用户层 `main-config.jsonc` 的 `color` 段，种类文件可覆盖。

实现为 SVG 滤镜 + 按色掩膜（按蓝毛特征生成 mask），不是整只 `hue-rotate`，所以皮肤与服饰不会被染色。

## 🔌 兼容性

- 已在 DSH `0.2.1-rc.3` / `0.2.2-alpha.2` / `0.2.2-rc.1` 上验证通过；安装方式与配置格式没有变化。
- 旧配置无需迁移：没有 `color` 字段时自动取默认（不变色）。

**Full Changelog**: https://github.com/PC2005-cloud/dsh-pet/compare/v0.4.6...v0.4.7
