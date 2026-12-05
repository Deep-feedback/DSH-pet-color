# 在当前安装的 dsh-pet@0.4.4 上安装 / 回滚

> 本包 `overlay-package/` 是基于 0.4.4 的完整改动文件。安装 = 把这些文件覆盖到已安装的插件目录。
> 插件目录（DSH desktop profile）：`C:\Users\PC\.dsh\profiles\desktop\node_modules\dsh-pet`
> 若你的 profile 不是 desktop，请把路径里的 `desktop` 换成实际 profile 名。

## 安装

```powershell
# 在解压后的本包目录执行（不需要管理员权限）
powershell -ExecutionPolicy Bypass -File install.ps1

# 或指定插件目录
powershell -ExecutionPolicy Bypass -File install.ps1 -Target "C:\Users\PC\.dsh\profiles\desktop\node_modules\dsh-pet"
```

安装脚本会先备份被覆盖的原始文件到 `backup-before-install\`（若不存在），再复制 `overlay-package\` 全部文件。

## 生效

1. 刷新 DeepSeek Harness 页面（重新加载插件客户端代码）；
2. 设置 → 桌宠配置 → 桌宠颜色；
3. 选颜色 → 保存 → 桌面 Helper 重启一次，宠物变色（若刷新后仍是旧卡片，重启一次 DSH）。

## 回滚

```powershell
powershell -ExecutionPolicy Bypass -File rollback.ps1
```

回滚会优先用 `backup-before-install\`（本次安装前的现场），否则用包内 `backup-original\`（0.4.4 原始文件）。

## 注意

- 插件被插件市场 / pnpm 重装后会被覆盖，需要重新执行 `install.ps1`。
- 本包不包含完整的 0.4.4 安装包，只包含本次改动涉及的文件。
