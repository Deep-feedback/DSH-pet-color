# dsh-pet 颜色 v2 独立验证报告（只换头发 / 耳朵 / 尾巴）

- 验证者：verifier2（独立验证，只读 `stage/`、`backup/`，只在 `tmp/verify2/` 写脚本与产物）
- 日期：2026-11-07
- 验证对象：`dsh-pet-color/stage/`（v2 交付候选）对照 `dsh-pet-color/backup/`（原始 0.4.4 插件）与已安装插件目录
- 环境：Node v24.21.0（全路径 `C:\Users\PC\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`）、Python 3.12.14（numpy/Pillow/lxml）
- 未重启 DSH / Electron；未修改 `stage/`、`backup/`、插件目录

---

## 0. 结论

**通过。未发现「必须修复」的功能性缺陷；发现 1 个「建议修复」的类型层问题（不影响运行时与构建产物）。**

要点：

1. **产物一致性 OK**：`lib/client.js` 21 个相关 region 中 **17 个 token 级完全一致**，其余 4 个逐处人工核对为 bundler 的正常等价改写（内部改名、`??=` 降级、声明顺序、tree-shaking），**没有漏镜像 / 走样 / 越界**；`colorFilterOf` 等 v1 残留已从 `lib/client.js`、`lib/index.js`、`shared-core.js` 全部清除。
2. **桌面 Helper OK**：`index.html` 的静态 `<filter id="dsh-pet-color">` 与 `colorFilterContent('dsh-pet-color', DEFAULT_COLOR)` 属性级逐字符一致（lxml 29 项检查全 PASS）；`shared-core.js` 的颜色段与 `src/shared/color.ts` token 级一致、14 个导出齐全；`sprite/init.js` 只在非默认色时改参数/设内联 filter，默认色/缺省/非法值不启用滤镜。三个 JS 文件 `node --check` 均通过。
3. **掩膜数学 OK**：numpy 精确复算 SVG（sRGB）管线与 `COLOR_MASK` 闭式解完全一致；头发样本 mask 0.937–1.000，皮肤 / 白围裙 / 深藏青衣服 / 眼睛 mask = 0；真实 `logo.png` 上 81.0% 不透明像素 mask=0，`R≥B` 的 40612 个皮肤/白围裙/暖色像素 mask 最大值 = 0，mask=0 像素换色后颜色差 = 1.1e-16。
4. **测试基线 OK**：base（backup/src）199 个 `*.test.ts`，patched（stage overlay）200 个；**新增失败 = 0**，两侧失败集合完全相同（23 个，均为副本缺依赖/沙箱环境问题）；`src/shared/color.test.ts` **9/9 全绿**，8 语言 locale 测试 3/3 绿。
5. **唯一发现（建议修复）**：`stage/src/client/pet/color-filter.ts:11` 从 `shared/color.ts` 导入类型 `ColorConfig`，但 `color.ts` 只 import 未 re-export 该类型 → `tsc --noEmit` 会报 TS2459；因是 `import type`，会被类型擦除，**运行时与构建产物不受影响**，不阻塞应用。
6. **应用状态提示**：已安装插件仍是 v1（`shared-core.js` 里仍有 `colorFilterOf`，`assets/pic` 里没有 `color-preview.png`）；`lib/index.js` 已与 stage 一致（v1 宿主侧先前已应用）。应用 stage 后需按第 6 节复验。

---

## 1. 验证环境与产物

| 项目 | 说明 |
| --- | --- |
| 测试副本 | `tmp/verify2/base`（backup 的 src/runtime/assets/package.json）与 `tmp/verify2/patched`（同上再覆盖 stage 的 29 个 src 文件 + runtime 3 文件 + assets/config.jsonc + assets/pic） |
| 产物对比 | `stage/lib/client.js`（754,150 B）逐 `//#region` 与 `stage/src` 比对；`stage/runtime/electron-helper/shared-core.js`（167,122 B）同样处理 |
| 脚本位置 | `tmp/verify2/scripts/`（比对/冒烟/数学/lxml 脚本）；日志与结果在 `tmp/verify2/checks.log`、`results-v2-*.json`、`logs/` |
| 只读约束 | 未写 stage/backup/已安装插件；所有脚本与报告都在 `tmp/verify2/` |

### 1.1 比对方法（为什么要信这份结果）

构建产物 ↔ 源码不能直接文本 diff（缩进、引号、注释、类型注解、bundler 折叠都不同）。本次用 **词法级语义比对**：

- region 正文（已是 JS）与 `stage/src`（Node `stripTypeScriptTypes` 去类型、去掉 import/export-from）都切成 token（跳过注释、统一字符串引号与转义），再归一 bundler 的等价改写：丢 `export` 关键字、`void 0↔undefined`、`!0/!1↔true/false`、尾随逗号、对象简写展开、相邻字符串常量折叠、`as` 断言去掉后残留的冗余括号、单语句块花括号、跨模块去重命名 `zh$1↔zh`。
- 归一后逐 token 比较。剩余差异逐处人工核对并归类（见 2.1 的 4 个「人工等价」）。

> 局限：这是**语义等价审查**，不是「重新构建后逐字节比对」。但这 4 类差异都能在产物体中定位到具体行并解释成因（见 2.1 备注），不存在无法解释的差异。

---

## 2. 逐文件审查结果

### 2.1 `lib/client.js` 产物一致性

bundle path：`stage/lib/client.js`（region 行号为该文件行号）。

| 源码 region | 结果 | 说明 |
| --- | --- | --- |
| `src/shared/color.ts`（34 行起） | **EQUAL**（578 tokens） | v2 全部符号齐全：`COLOR_FILTER_ID` / `COLOR_MASK` / `colorFilterParams` / `colorMaskMatrix` / `colorMaskGain` / `colorFilterContent` / `petVideoFilterOf` / `imageColorFilterOf` / `isDefaultColor` / `normalizeColor`；无 `colorFilterOf` 残留；全文件 `hue-rotate(` 0 处 |
| `src/client/pet/color-filter.ts`（681 行起） | **人工等价**（465 vs 465 tokens） | 两侧 token 数完全相同；差异只有 4 个内部标识符改名（`COLOR_FILTER_CONTAINER_ATTR` vs `CONTAINER_ATTR`、`COLOR_PRESET_ID_PREFIX` vs `PRESET_ID_PREFIX`、`ensureColorFilterContainer` vs `ensureContainer`、`ensureColorFilterDefinition` vs `ensureFilter`）与 1 处 `if (bright) for (...)` 少一层花括号——语义等价。bundle 行号：容器标记 682、`createdPresets` 684、`ensureColorFilterDefinition` 700、`ensureColorFilter` 716、`presetFilterUrl` 727 |
| `src/client/settings/color-card.ts`（4833 行起） | **EQUAL**（985 tokens） | 预览 `src = ROUTE_PATH + '/pic/color-preview.png'`（bundle 4846）；渲染时 `ensureColorFilter(color)`（4858）；预览 `style.filter = imageColorFilterOf(color)`（4914）；色板 `presetFilterUrl(index, preset.color)`（4950）；8 预设、3 滑杆、恢复原色逻辑与源码一致 |
| `src/client/settings/css.ts`（3659 行起） | **EQUAL**（330 tokens） | 颜色块与源码逐字符一致：`.dsh-pet-cfg__colorPreviewImg{...width:120px;height:120px;object-fit:contain}`（bundle 3741）、`__swatch{width:44px;height:44px;...}`（3744）、`__swatchImg{width:100%;height:100%;object-fit:contain}`（3749）、`__colorRow/__colorPanel/__colorActions` 等（3740-3755） |
| `src/client/settings/locales/{zh,en,ja,es,fr,de,ru,pt}.ts` | **EQUAL** ×8（各 957 tokens） | 另做键级显式比对：8 语言均 238 键、键集合与源码一致、**5 个 color 文案键逐字符一致**；zh 的 5 条与 PLAN2 指定中文逐字一致（zh.ts:210/212/216/218/220） |
| `src/client/settings/locales/index.ts` | **EQUAL**（26 tokens） | `NS` / `dicts` 与源码一致（该文件未改动，对比取 backup 源码） |
| `src/client/pet/card/view.ts`（1169 行起） | **EQUAL**（366 tokens） | `videoFilter` 属性；两路 video `...(props.videoFilter === '' ? {} : { style: { filter: props.videoFilter } })` 在 bundle 1201/1206；空串不覆盖 CSS 的 alpha 修正 |
| `src/client/pet/card/runtime.ts`（13527 行起） | **人工等价**（1800 vs 1797 tokens） | `ensureColorFilter(cfg.color)`（bundle 13617）、`videoFilter: petVideoFilterOf(cfg.color)`（13818）都在；唯一差异是 `menuActionsRef.current ??= createMenuActions(...)` 被目标运行时降级为 `menuActionsRef.current ?? (menuActionsRef.current = createMenuActions(...))`（bundle 13702，LHS 无副作用，语义相同，多 3 个 token） |
| `src/client/settings.ts`（8871 行起） | **人工等价**（2436 vs 2437 tokens） | 唯一差异是 `ColorCard` 的声明位置：bundle 里在 `GlobalCard` 之前（8901/8902），源码在后面（settings.ts:83）；各卡片工厂相互独立，`h(ColorCard, { busy, color, onChange: patchColor })` 渲染顺序未变（settings.ts:396） |
| `src/shared/config.ts`（5706 行起） | **人工等价**（219 vs 238 tokens） | client bundle 里 `isDesktopVisible` 被 tree-shaking（client 未使用；`isWebVisible` 保留且在 bundle 13985 被使用）；`color: conf.color` 在 5725 行，与源码一致 |
| `src/client/settings/config/read.ts`（4036） | **EQUAL**（787 tokens） | color 读取/默认合并一致 |
| `src/client/settings/config/http.ts`（4118） | **EQUAL**（737 tokens） | SaveFields / buildSaveBody 的 color 一致 |
| `src/client/settings/config/validate-form.ts`（4310） | **EQUAL**（359 tokens） | `invalidColor` 校验一致 |
| `src/client/settings/config/write-flow.ts`（4330） | **EQUAL**（513 tokens） | 保存流程 color 一致 |

其它检查：

- `node --check stage/lib/client.js` → **exit 0**；`stage/lib/index.js` → **exit 0**。
- `colorFilterOf` 词边界搜索：`lib/client.js`、`lib/index.js`、`shared-core.js` **均为 0 处**（v1 遗留已清除）。
- 变更范围核对：`shared-core.js` 与 backup 的 61 个公共 region 中 **60 个逐字符相同**，仅 `src/shared/config.ts` 因新增 `color: conf.color` 一行而不同；新增的 `src/shared/color.ts` region 即 v2 颜色段。

### 2.2 桌面 Helper 产物

| 文件 | 结果 |
| --- | --- |
| `runtime/electron-helper/index.html` | 新增 `<filter id="dsh-pet-color">`（stage 第 332-365 行），在隐藏 SVG `<defs>` 内、alpha-fix 滤镜之后。lxml 解析 SVG 片段合法，**29 项检查全 PASS**：外层 `color-interpolation-filters="sRGB"` + `x/y="-10%"` + `width/height="120%"`；10 个图元顺序与 `colorFilterContent` 一致；子节点 id `dsh-pet-color-hue/sat/bright` 齐全；`hue values=0`、`sat values=1`、三个 `feFunc slope=1`；掩膜矩阵 `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 1 0 -0.22` 与 `COLOR_MASK.offset=0.22` 逐字符一致；`feFuncA slope=10`（=gain）；`maskInv slope=-1 intercept=1`；两个 `operator="in"`；`arithmetic k1=0 k2=1 k3=1 k4=0`；`in="SourceGraphic"` 且自带 alpha 修正 `intercept="-0.0039215686"`；文档内 id 全局唯一；原 `dsh-pet-alpha-fix` 滤镜与 `video.pet-video` 的 CSS 未变 |
| `runtime/electron-helper/shared-core.js` | `src/shared/color.ts` region **578 tokens 与源码 EQUAL**（注释措辞不同，代码 token 完全一致）；`src/shared/config.ts` region **238 tokens EQUAL**；14 个颜色相关导出齐全（`COLOR_FILTER_ID/COLOR_MASK/COLOR_RANGE/DEFAULT_COLOR/ALPHA_FIX_FILTER_ID/colorFilterContent/colorFilterParams/colorMaskGain/colorMaskMatrix/imageColorFilterOf/isColorValid/isDefaultColor/normalizeColor/petVideoFilterOf`），`colorFilterOf` 不存在；`flattenConfigPets` 含 `color: conf.color`（1096 行）；`node --check` exit 0 |
| `runtime/electron-helper/sprite/init.js` | `buildDom()` 第 152-166 行的颜色块与 PLAN2 伪代码一致：`const colorFilter = S.petVideoFilterOf(this.pet.color); if (colorFilter) { 更新 hue/sat/bright 三节点参数；两路 video.style.filter = colorFilter }`。stub-DOM 冒烟 12 项断言全 PASS：彩色 → 5 次 setAttribute + 两路 `url(#dsh-pet-color)`；默认色 / 缺 `color` / 非法值 → 不设 filter、不动参数；`className` 未破坏；`node --check` exit 0 |
| 三个 JS 文件 `node --check` | `shared-core.js` 0、`sprite/init.js` 0、`lib/client.js` 0、`lib/index.js` 0 |

> 设计核对：`petVideoFilterOf` / `imageColorFilterOf` 在 v2 只返回 `url(#dsh-pet-color)`（不再拼 alpha-fix）——这是正确的，因为颜色滤镜内部第一个图元就是同样的 alpha 修正（`feFuncA slope=1 intercept=-1/255`），内联 filter 会整体覆盖 CSS 的 `url(#dsh-pet-alpha-fix)`，不会丢 alpha 修正。

### 2.3 浏览器侧新文件冒烟（补充项）

`stage/src/client/pet/color-filter.ts` 没有单测。用最小 DOM 桩直接 import 该 TS 文件（Node 类型擦除）验证：首次调用只建 1 个容器 `<svg data-dsh-pet-color-filter>` + 主滤镜（sRGB/-10%/120%）、默认色写恒等参数；再调用**幂等**（不新建定义，只更新 3 个参数）；`presetFilterUrl(0)/ (1)` 按序号建静态滤镜并返回 `url(#dsh-pet-color-preset-<n>)`，重复调用不覆盖；无 `document` 时安全返回。**全部 PASS**（`tmp/verify2/scripts/color-filter-smoke.mjs`）。

---

## 3. 掩膜数学抽检（Python/numpy，sRGB 语义）

按 `shared/color.ts` 的 `COLOR_MASK` 实现完整 SVG 管线：`feComponentTransfer` alpha 修正 → `feColorMatrix type=hueRotate/saturate/matrix` → `feComponentTransfer`（slope）→ 两个 `feComposite operator=in` → `arithmetic k1=0 k2=1 k3=1 k4=0`（预乘语义），每个图元结果 clamp 到 [0,1]。掩膜闭式解：`mask = clamp(((B−R) − 0.22) × 10, 0, 1)`。

### 表 A：给定样本（换色参数 hue=120 / sat=100 / bright=100）

| 样本 | RGB | B−R | mask | 换色后 RGB | ΔRGB |
| --- | --- | --- | --- | --- | --- |
| 头发-亮 | (116,164,204) | 0.3451 | **1.0000** | (218,137,168) | 0.3999 |
| 头发-中 | (76,92,156) | 0.3137 | **0.9373** | (151,77,82) | 0.2947 |
| 头发-暗 | (84,108,164) | 0.3137 | **0.9373** | (163,91,102) | 0.3081 |
| 头发-更暗（阴影） | (60,72,120) | 0.2353 | 0.1529 | (69,70,111) | 0.0361 |
| 皮肤 | (255,224,208) | −0.1843 | **0.0000** | (255,224,208) | 0.0000 |
| 白色围裙 | (252,252,252) | 0.0000 | **0.0000** | (252,252,252) | 0.0000 |
| 深藏青衣服-1 | (52,60,100) | 0.1882 | **0.0000** | (52,60,100) | 0.0000 |
| 深藏青衣服-2 | (43,52,84) | 0.1608 | **0.0000** | (43,52,84) | 0.0000 |
| 眼睛-深色 | (30,40,70) | 0.1569 | **0.0000** | (30,40,70) | 0.0000 |
| 透明 (0,0,0) | (0,0,0) | 0.0000 | **0.0000** | (0,0,0) | 0.0000 |

### 表 B：边界梯度（过渡带 0.22–0.32，宽度 0.10）

| B−R | 0.18 | 0.20 | 0.21 | 0.22 | 0.23 | 0.24 | 0.26 | 0.28 | 0.30 | 0.32 | 0.34 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| mask | 0 | 0 | 0 | ~0.04* | 0.114 | 0.231 | 0.428 | 0.624 | 0.820 | 1.000 | 1.000 |

\* 该行是 8bit 量化后的实际样本（B−R≈0.2235），说明阈值附近是连续线性过渡，没有硬边。

### 表 C：200 组随机颜色

- 闭式 mask vs 管线矩阵复算：`max|diff| = 0`。
- 默认参数（0/100/100）下最终 RGB 与输入最大差 `1.1e-16`（恒等）；alpha 由 1 → 254/255（滤镜内 alpha 修正，与桌面原 `dsh-pet-alpha-fix` 同款，不是回归）。
- `mask==0` 的 143 个随机色换色后颜色差 = 1.1e-16（严格不变）；`mask==1` 的 45 个色确实被替换为换色层。

### 表 D：真实素材 `assets/logo.png`（256×256，只读安装目录原图）

| 掩膜区间 | 像素 | 占比 | 平均 RGB |
| --- | --- | --- | --- |
| mask = 0（完全保持原色） | 53111 | 81.04% | (221,220,224) |
| 0 < mask < 0.05 | 235 | 0.36% | (56,65,113) |
| 0.05 ≤ mask < 0.5 | 2319 | 3.54% | (68,82,131) |
| 0.5 ≤ mask < 0.95 | 6721 | 10.26% | (74,93,150) |
| mask ≥ 0.95（头发主色） | 3150 | 4.81% | (79,116,173) |

- 不透明且 `R≥B`（皮肤/白围裙/暖色）像素 40612 个，mask 最大值 **0.000**；近白（RGB 均≥240）39955 个，mask 最大值 **0.000** → 皮肤与白围裙数学上不可能被选中。
- mask==0 的不透明像素换色后最大通道差 = 1.1e-16；mask>0.5 的头发区占不透明像素 15.1%，换色后平均通道差 0.170。
- 竖直分区：上部 17.6% / 中部 21.0% / 下部 8.4% 像素 mask>0.5，其平均 RGB 分别 (77,99,155)、(77,107,162)、(71,96,158)——都是「蓝毛」色，与深藏青衣服 (43–60, 52–60, 84–100) 明显不同；下部蓝色区对应尾巴，不是衣服。

**结论：阈值 0.22 / 增益 10 合适。**
皮肤、白围裙的 B−R ≤ 0，数学上恒为 0；深藏青衣服实测 B−R 0.16–0.19，低于 0.22，mask=0；头发主色 0.31–0.35 → mask 0.94–1.00，头发阴影 0.235 → 0.15 形成自然过渡；过渡带 0.22–0.32 提供 10× 增益的平滑渐变。

> 风险（不影响本次结论，见第 5 节）：深藏青衣服与阈值的最小余量只有 0.03–0.06；真实 webm 帧经 VP9 压缩/调色后色值可能漂移，若漂到 0.22 以上会出现 0–0.1 量级的轻微 mask（轻微透色）。本次只对 `logo.png` 做了像素级验证，**未在真实视频帧上抽检**。

---

## 4. 测试基线对比（base = backup/src，patched = stage overlay）

方法：把 base / patched 复制成两个完整插件副本（含 src/runtime/assets/package.json，均在 node_modules 之外），**逐个直接执行** `src/**/*.test.ts`（`node --experimental-strip-types <file>`，不用 `node --test`，避开沙箱 EPERM），按退出码判定；每个文件 stdout/stderr 落盘。

| 版本 | 测试文件 | 通过 | 失败 |
| --- | --- | --- | --- |
| base（backup/src） | 199 | 176 | 23 |
| patched（stage overlay） | 200（+ 新增 `src/shared/color.test.ts`） | 177 | 23 |

- **新增失败 = 0**；base 失败集合与 patched 失败集合**完全相同**（没有修复也没有引入）。
- patched 独有的只有新增的 `src/shared/color.test.ts` → **exit 0，9/9 全绿**（`tests 9 / pass 9 / fail 0`）。
- 受影响测试点名全绿：`src/client/settings/locales/index.test.ts`（3/3）、`src/host/config.test.ts`、`src/client/settings/config/{read,http,validate-form,write-flow}.test.ts`、`src/client/settings/css.test.ts`、`src/shared/config.test.ts` 等。
- 23 个既有失败的原因（base 与 patched 一致，与本次改动无关）：
  - 19 个：副本无 `node_modules` → `ERR_MODULE_NOT_FOUND`（`zod`、`@deepseek-ai/*` 等依赖）；
  - 4 个（`host/dpi-linearization`、`host/helper-process`、`host/host-liveness`、`host/log-file`）：副本缺 `scripts/` 静态文件（`prepack-check.js`、`start-desktop.mjs`）或沙箱子进程 `spawn EPERM`。
- 证据：`tmp/verify2/results-v2-base.json`、`tmp/verify2/results-v2-patched.json`、`tmp/verify2/logs/v2-base/`、`tmp/verify2/logs/v2-patched/`。

---

## 5. 其它检查

| 项 | 结果 |
| --- | --- |
| 29 个 stage TS 文件语法（`scripts/check-ts.mjs --experimental-vm-modules`） | 全 ok，exit 0 |
| `stage/assets/config.jsonc` | 插件自带的 JSONC 解析器解析通过；`color={"hue":0,"saturation":100,"brightness":100}`；v2 相对已安装只改注释文字（数值、键集合不变） |
| `stage/assets/pic/color-preview.png` | 有效 PNG，372×360 RGBA（透明背景）；`/pic/<file>` 路由映射到包内 `assets/pic`（`host/routes/assets.ts`），package.json `files` 已含 `assets/pic` |
| 包内 import/export 静态交叉检查 | 29 个改动文件 213 个包内 import 名：**1 个问题**（见问题清单 Q1），其余全部能在目标模块导出中找到 |
| 应用状态 | `stage/lib/index.js` 与已安装插件**完全相同**（v1 宿主侧已应用）；`stage/lib/client.js`、`runtime/electron-helper/{index.html,shared-core.js,sprite/init.js}`、`assets/pic/color-preview.png` 与已安装不同（已安装仍是 v1，`shared-core.js` 里还有 `colorFilterOf`）→ **v2 尚未应用到插件目录**（Lead 统一 apply） |

---

## 6. 问题清单

### 6.1 必须修复（阻塞应用）

**无。**

### 6.2 建议修复（不阻塞应用 / 不影响运行时）

**Q1. `stage/src/client/pet/color-filter.ts:11` 类型导入指向未导出该类型的模块**

- 代码：`import { COLOR_FILTER_ID, colorFilterContent, colorFilterParams, type ColorConfig } from '../../shared/color.ts';`
- `shared/color.ts` 只 `import type { ColorConfig } from './types.ts';`（第 14 行），**没有 re-export** `ColorConfig`。
- 影响：TypeScript 类型检查会报 **TS2459 / TS2305**（“declares ColorConfig locally, but it is not exported”）；因为它是 `import type`，被类型擦除 → 运行时、`node --experimental-strip-types`、tsdown 打包产物均不受影响（本次 29 文件 check-ts 语法、全部测试、产物核对都通过）。
- 证据：`tmp/verify2/scripts/import-export-check.mjs` 静态交叉核对（213 个 import 名中仅此 1 个问题）。
- 建议修复（任选其一）：① 改为 `import type { ColorConfig } from '../../shared/types.ts';`；② 或在 `shared/color.ts` 加 `export type { ColorConfig };`（PLAN2 的接口描述里本来就把 `ColorConfig` 当共享类型用）。

### 6.3 观察（非缺陷，建议后续统一 / 知悉）

- **Q2. 产物内部命名与源码不一致**：`lib/client.js` 的 `color-filter` region 用 `COLOR_FILTER_CONTAINER_ATTR` / `COLOR_PRESET_ID_PREFIX` / `ensureColorFilterContainer` / `ensureColorFilterDefinition`，而 `stage/src/client/pet/color-filter.ts` 用 `CONTAINER_ATTR` / `PRESET_ID_PREFIX` / `ensureContainer` / `ensureFilter`；token 数完全相同、语义等价。**不影响功能**，但会让「产物 ↔ 源码」对照变难，后续若重新构建建议以构建产物为准统一。
- **Q3. bundler 等价改写**（均已逐处核对）：`runtime.ts` 的 `??=` 被降级为 `a ?? (a = …)`；`settings.ts` 的 `ColorCard` 声明顺序不同；`shared/config.ts` 的 `isDesktopVisible` 在 client bundle 被 tree-shaking（client 未使用，helper bundle 里两个都在）。均属正常构建行为，无需修改。
- **Q4. 单例滤镜 id**：web 侧主滤镜 id 固定为 `dsh-pet-color`，所有宠物共享；若未来允许不同 pet pack 配不同 `color`，会出现「最后一个渲染的宠物决定全局滤镜」的问题。当前 PLAN2 明确为「共享色 / 全局默认」，符合设计；记录为未来扩展注意点。

### 6.4 未验证点 / 风险

1. **真实视频帧未抽检**：掩膜阈值只在 `logo.png`（256×256）上做了像素级验证；真实 `assets/webm` 帧经 VP9 压缩后色值可能漂移，深藏青衣服距阈值仅 0.03–0.06 余量 → **存在轻微透色的理论风险**。建议应用后实际启动桌面 Helper，用彩色预设截图对比衣服区域；或对 1–2 帧 webm 解码后跑本报告的数学脚本。
2. **真实 Electron / 浏览器渲染未运行**：按要求未重启 DSH/Electron、未做浏览器自动化。Helper 的实际画面、设置页真实交互（React 渲染、`innerHTML` 注入 SVG 在 Electron Chromium 的行为）只由 stub DOM + lxml + SVG 语义数学覆盖；Electron Chromium 支持 SVG 元素 `innerHTML` 与跨元素 `filter:url(#…)` 引用，风险低但未实测。
3. **多宠物不同颜色未测**：见 Q4。
4. **23 个既有测试失败**属环境性（副本缺依赖/沙箱限制），本次无法证明这些路径下的行为，但它们与颜色改动无交集（失败文件均未 import 颜色相关模块）。

---

## 7. 证据文件（均在 `tmp/verify2/`）

| 文件 | 内容 |
| --- | --- |
| `scripts/compare-regions.mjs` + `checks.log` | lib/client.js / shared-core.js 的 region token 级比对结果（含 4 处人工等价说明） |
| `scripts/compare-bundles.mjs` | backup vs stage 的 shared-core.js 逐 region 对比（60/61 相同，仅 config region 多 `color: conf.color`） |
| `scripts/locale-compare.mjs` | 8 语言 locale 产物对象 vs 源码逐键比对（238 键 ×8，5 个 color 键） |
| `scripts/verify-desktop.mjs` | shared-core + index.html 静态滤镜 + sprite/init.js buildDom 的 50+ 断言 |
| `scripts/index-filter-lxml.py` + `lxml-output.txt` | lxml 解析 index.html 隐藏 SVG、滤镜结构与属性逐项核对（29 项） |
| `scripts/mask-math.py` + `mask-math-output.txt` | 掩膜/管线数学抽检（表 A–D） |
| `scripts/color-filter-smoke.mjs` | 浏览器侧 `ensureColorFilter` / `presetFilterUrl` 桩 DOM 冒烟 |
| `scripts/import-export-check.mjs` | 29 个改动文件 213 个包内 import 名的静态交叉检查（发现 Q1） |
| `results-v2-base.json` / `results-v2-patched.json` / `logs/` | 199/200 个测试的逐文件退出码与输出 |
| `tmp/verify2/checks.log` | 以上所有 Node/Python 检查的汇总日志（含每条 EXIT 码） |

## 8. 复跑命令（简）

```powershell
$node='C:\Users\PC\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe'
$py='C:\Users\PC\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe'
$ws='C:\Users\PC\Documents\deepseek-harness\default-workspace\dsh-pet-color'
& $node --no-warnings "$ws\tmp\verify2\scripts\compare-regions.mjs"
& $node --no-warnings "$ws\tmp\verify2\scripts\compare-regions.mjs" "$ws\stage\runtime\electron-helper\shared-core.js" --only 'src/shared/color.ts'
& $node --no-warnings --experimental-strip-types "$ws\tmp\verify2\scripts\locale-compare.mjs"
& $node --no-warnings "$ws\tmp\verify2\scripts\verify-desktop.mjs"
& $node --no-warnings --experimental-strip-types "$ws\tmp\verify2\scripts\color-filter-smoke.mjs"
& $node --no-warnings "$ws\tmp\verify2\scripts\compare-bundles.mjs" "$ws\backup\runtime\electron-helper\shared-core.js" "$ws\stage\runtime\electron-helper\shared-core.js"
& $py "$ws\tmp\verify2\scripts\index-filter-lxml.py"
& $py "$ws\tmp\verify2\scripts\mask-math.py"
& $node --no-warnings "$ws\tmp\verify2\scripts\run-tests.mjs" "$ws\tmp\verify2\patched" "v2-patched" 120
```
