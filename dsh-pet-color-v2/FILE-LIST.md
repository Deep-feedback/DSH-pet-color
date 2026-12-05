# 改动文件清单

共 36 个文件（相对插件包根 / 仓库里的 `dsh-pet/` 目录）。

| 文件 | 状态 | 源码补丁 | 大小 |
| --- | --- | --- | --- |
| `assets/config.jsonc` | 修改 | 是 | 37,156 |
| `assets/pic/color-preview.png` | 新增 | 二进制 | 216,644 |
| `lib/client.js` | 修改 | 构建产物 | 754,150 |
| `lib/index.js` | 修改 | 构建产物 | 323,813 |
| `runtime/electron-helper/index.html` | 修改 | 是 | 15,424 |
| `runtime/electron-helper/shared-core.js` | 修改 | 构建产物 | 167,122 |
| `runtime/electron-helper/sprite/init.js` | 修改 | 是 | 18,523 |
| `src/client/pet/card/runtime.ts` | 修改 | 是 | 15,865 |
| `src/client/pet/card/view.ts` | 修改 | 是 | 6,211 |
| `src/client/pet/color-filter.ts` | 新增 | 是 | 4,019 |
| `src/client/settings.ts` | 修改 | 是 | 23,794 |
| `src/client/settings/color-card.ts` | 新增 | 是 | 8,982 |
| `src/client/settings/config/http.test.ts` | 修改 | 是 | 9,337 |
| `src/client/settings/config/http.ts` | 修改 | 是 | 9,240 |
| `src/client/settings/config/read.ts` | 修改 | 是 | 8,094 |
| `src/client/settings/config/validate-form.test.ts` | 修改 | 是 | 4,528 |
| `src/client/settings/config/validate-form.ts` | 修改 | 是 | 3,653 |
| `src/client/settings/config/write-flow.ts` | 修改 | 是 | 4,856 |
| `src/client/settings/css.ts` | 修改 | 是 | 19,683 |
| `src/client/settings/locales/de.ts` | 修改 | 是 | 25,583 |
| `src/client/settings/locales/en.ts` | 修改 | 是 | 22,841 |
| `src/client/settings/locales/es.ts` | 修改 | 是 | 26,998 |
| `src/client/settings/locales/fr.ts` | 修改 | 是 | 27,803 |
| `src/client/settings/locales/ja.ts` | 修改 | 是 | 32,374 |
| `src/client/settings/locales/pt.ts` | 修改 | 是 | 24,793 |
| `src/client/settings/locales/ru.ts` | 修改 | 是 | 39,778 |
| `src/client/settings/locales/zh.ts` | 修改 | 是 | 21,767 |
| `src/host/config.test.ts` | 修改 | 是 | 71,460 |
| `src/host/config/constants.ts` | 修改 | 是 | 4,351 |
| `src/host/config/save.ts` | 修改 | 是 | 17,205 |
| `src/host/config/validate.ts` | 修改 | 是 | 11,916 |
| `src/shared/color.test.ts` | 新增 | 是 | 4,037 |
| `src/shared/color.ts` | 新增 | 是 | 8,313 |
| `src/shared/config.ts` | 修改 | 是 | 3,371 |
| `src/shared/index.ts` | 修改 | 是 | 1,473 |
| `src/shared/types.ts` | 修改 | 是 | 15,363 |

## 提交到仓库时的注意事项

- **只提交源码/资源**（`src/**`、`assets/config.jsonc`、`assets/pic/color-preview.png`、`runtime/electron-helper/index.html`、`runtime/electron-helper/sprite/init.js`）；
- **不要提交** `lib/**`、`runtime/electron-helper/shared-core.js`（构建产物，`pnpm build` 会生成）；
- `assets/pic/color-preview.png` 是二进制，不在 `patch/dsh-pet-color-v2-source.patch` 里，需要单独复制；
- 补丁基于 0.4.4；上游 main 已是 0.4.6，先 `git apply --3way`，冲突时按 `UPLOAD-TO-GITHUB.md` 手工合并。

- 源码补丁包含 32 个文件；构建产物补丁包含 3 个文件。
