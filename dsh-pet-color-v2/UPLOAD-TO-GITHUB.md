# 发布到 GitHub / DSH 社区：完整步骤

## 0. 现状（2026-11-08 核实）

- 仓库：<https://github.com/PC2005-cloud/dsh-pet>（**monorepo**：插件本体在 `dsh-pet/` 子目录，仓库根是文档与素材）。
- 最新 Release：**v0.4.6**（2026-11-08 发布，自动构建 `dsh-pet-win-x64.zip`）；工作流：`.github/workflows/release-app.yml`（push tag 自动出 Release）。
- npm：`dsh-pet@0.4.6` **已被标记 deprecated**（"Package no longer supported"）。若继续发 npm，请先确认是否要取消/沿用该状态。
- 社区目录：dshhub.dev、findharness、deepseekharnessplugins、dshbase 等已收录 dsh-pet，一般跟随 GitHub Release / npm 自动更新；`awesome-dsh-plugin/awesome-dsh-plugin` 目录里未检索到 dsh-pet 条目（可选补一条，见 `optional/market-listing.yml`）。
- 本包补丁基于 **0.4.4**（本机安装版）；上游 main 已是 **0.4.6**。补丁只涉及少量文件的小插入与两个新增文件，`git apply --3way` 大概率可自动合并；如有冲突，用 `overlay-package/` 里的完整文件按“只取颜色相关段”手工合并即可。

> ⚠️ 本环境无法登录你的 GitHub、也无法从这里直连外网执行 `git push`（只有只读网络）。所以 push / 提 PR / 发 Release 需要你执行下面的命令。

## 1. 推荐路径：在本地仓库开分支 → 应用补丁 → 构建测试 → push → 合并 → 发版

```bash
# 1) 克隆你的仓库（若已有本地 clone 可跳过）
git clone https://github.com/PC2005-cloud/dsh-pet.git
cd dsh-pet

# 2) 开分支
git checkout -b feat/pet-color

# 3) 应用源码补丁（在仓库根执行；补丁路径以 dsh-pet/ 为前缀）
git apply --3way /path/to/dsh-pet-color-v2/patch/dsh-pet-color-v2-source.patch

# 4) 新增的预览图（二进制，补丁不含）
copy /path/to/dsh-pet-color-v2/overlay-package/assets/pic/color-preview.png dsh-pet/assets/pic/color-preview.png
#   macOS/Linux: cp .../overlay-package/assets/pic/color-preview.png dsh-pet/assets/pic/

# 5) 安装依赖、构建、测试（仓库自带 pnpm + tsdown 流水线）
cd dsh-pet
pnpm install
pnpm build          # 生成 lib/*、runtime/electron-helper/shared-core.js
pnpm typecheck
pnpm test
pnpm lint
pnpm format:check

# 6) 提交
git add -A
git commit -F /path/to/dsh-pet-color-v2/COMMIT-MESSAGE.txt
git push -u origin feat/pet-color
# 到 GitHub 开 PR（正文用 PR-BODY.md），或你自己仓库直接合并到 main

# 7) 发版（若你是仓库所有者且要立刻发布）
git checkout main && git pull
git tag v0.4.7 && git push origin v0.4.7
# release-app.yml 会自动构建 Release 资产；Release Notes 用 RELEASE-NOTES-v0.4.7.md
```

### 补丁冲突怎么处理

`git apply --3way` 会标出冲突文件。颜色功能的改动集中在：

- 新增文件：`dsh-pet/src/shared/color.ts`、`dsh-pet/src/shared/color.test.ts`、`dsh-pet/src/client/pet/color-filter.ts`、`dsh-pet/src/client/settings/color-card.ts`（整份新增，直接取 `overlay-package/` 的版本即可）；
- 小插入：`shared/types.ts`（ColorConfig/Pet.color）、`shared/config.ts`（color 拍平）、`shared/index.ts`（export）、`host/config/{constants,validate,save}.ts`（color 校验/白名单）、`assets/config.jsonc`（color 默认段+注释）、`client/settings.ts`（状态与卡片接线）、`client/settings/config/{read,http,validate-form,write-flow}.ts`、8 个 locale（新增 20 个 color 键）、`client/pet/card/{view,runtime}.ts`（videoFilter）、`runtime/electron-helper/index.html`（滤镜定义）、`runtime/electron-helper/sprite/init.js`（应用滤镜）；
- 冲突时以 `overlay-package/` 的完整文件为准，但**只合并颜色相关段落**，不要整文件覆盖（避免回退 0.4.5/0.4.6 的语音/桌面端修复）。

## 2. 备选路径：只改仓库、让 CI 构建（不装 pnpm）

GitHub 网页上新建分支，按 `FILE-LIST.md` 逐个新增/替换文件（内容取 `overlay-package/`），其中：

- 只提交 **源码/资源**：`dsh-pet/src/**`、`dsh-pet/assets/config.jsonc`、`dsh-pet/assets/pic/color-preview.png`、`dsh-pet/runtime/electron-helper/index.html`、`dsh-pet/runtime/electron-helper/sprite/init.js`；
- **不要提交** `lib/**`、`runtime/electron-helper/shared-core.js`（构建产物，CI/发布流程会生成）；
- 仓库自己的 `pnpm build`/`prepack` 会做 typecheck/lint/format/测试。

> 网页逐个传 30+ 文件较繁琐，建议仍走路径 1（本地 git）。

## 3. 只给社区用、不改仓库

把本包 `overlay-package/` + `install.ps1` 作为 GitHub Release 附件或 Gist 分享，别人对已安装的 0.4.4 一键安装。缺点是版本升级后需重新应用。

## 4. 社区目录（可选）

`awesome-dsh-plugin/awesome-dsh-plugin` 的 CI 会读取**仓库根目录**的 `package.json` 来检查 `dsh.bundle`；而本仓库是 monorepo（包在 `dsh-pet/` 子目录），因此直接提交大概率会被这道检查拦下，不建议为本功能单独提交。dsh-pet 已经被 dshhub.dev、findharness、deepseekharnessplugins、dshbase 等聚合站收录，这些站一般跟随 GitHub Release / npm 自动更新——**把版本发出来比手动提目录更有效**。

若确实要进 awesome 列表，需要先和列表维护者确认“monorepo 子目录包”的处理方式（例如根目录放一个薄壳 `package.json`），而不是强行提 `data/plugins/PC2005-cloud__dsh-pet.yml`。本包附带的 `optional/market-listing.yml` 仅供沟通时参考，不是可直接提交的条目。

## 5. 发布前检查清单

- [ ] `pnpm build` 通过（会生成 `lib/*` 与 `runtime/electron-helper/shared-core.js`）
- [ ] `pnpm typecheck` / `pnpm lint` / `pnpm format:check` 通过
- [ ] `pnpm test` 全绿（含新增 `src/shared/color.test.ts`）
- [ ] 设置页实际拖动滑杆：头发/耳朵/尾巴变色，皮肤与衣服不变
- [ ] 桌面模式保存后 Helper 重启、宠物变色
- [ ] `assets/config.jsonc` 的 color 注释与 `CONFIG.md` / `FEATURES.md` 文案一致（可参考 `optional/docs-snippets.md`）
- [ ] Release Notes 已写（`RELEASE-NOTES-v0.4.7.md`）
- [ ] 若发 npm：确认 deprecated 状态如何处理、版本号 bump
