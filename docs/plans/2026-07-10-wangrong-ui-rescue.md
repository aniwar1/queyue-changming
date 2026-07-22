# 王荣荣耀界面与启动体验 Implementation Plan

**Goal:** 修复战场启动无反馈与故障不可恢复问题，并把首页和战斗页重构为清晰、克制的赛事作战台。

**Architecture:** 保留现有 React + Canvas 引擎和 Express 排行榜，不改玩法数据。前端组件增加可测试的启动状态机与错误恢复，API 封装增加健壮响应解析；视觉通过现有 CSS 和少量语义结构调整完成。

**Tech Stack:** React 18、TypeScript、Vite、Vitest、Testing Library、Canvas 2D、Express。

---

### Task 1: 建立前端测试基线

**Files:**
- Modify: `frontend/package.json`
- Modify: `frontend/package-lock.json`
- Create: `frontend/src/test/setup.ts`
- Create: `frontend/vitest.config.ts`

1. 安装 Vitest、jsdom、Testing Library，并增加 `npm test`。
2. 配置 jsdom 与 jest-dom matchers。
3. 运行空测试基线，确认测试运行器可用。

### Task 2: 启动状态与重试

**Files:**
- Test: `frontend/src/components/GameCanvasAdvanced.test.tsx`
- Modify: `frontend/src/components/GameCanvasAdvanced.tsx`

1. 先写测试：构造器抛错时出现“战场启动失败”和“重新建立”。
2. 运行测试确认因缺少错误状态而失败。
3. 实现 `booting/ready/error` 状态、异常捕获、实例清理与 retry key。
4. 再写正常启动测试：首个快照后显示“战场已就绪”。
5. 运行测试和前端构建，确认转绿。

### Task 3: API 错误隔离

**Files:**
- Test: `frontend/src/api/index.test.ts`
- Modify: `frontend/src/api/index.ts`

1. 先写测试：空的 500 响应返回友好错误，不抛 JSON 解析异常。
2. 运行测试确认失败。
3. 改为先读取文本、按内容类型安全解析，并对非 2xx/空响应归一化错误。
4. 运行测试确认通过。

### Task 4: 作战台视觉重构

**Files:**
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/components/GameCanvasAdvanced.tsx`
- Modify: `frontend/src/components/Leaderboard.tsx`
- Modify: `frontend/src/index.css`
- Modify: `frontend/src/advanced.css`

1. 重排首页语义结构：战役简报、操作清单、主行动和榜单。
2. 将战斗 HUD 从画布覆盖层移至画布上方状态条。
3. 重写设计 tokens、排版、边界、响应式与 focus 状态。
4. 逐项检查 DESIGN_CHARTER 禁止项和移动端溢出。

### Task 5: 端到端验证与发布

**Files:**
- Modify: `.gitignore`
- Modify: `deploy.json`

1. 运行 `npm test`、前后端 build、`backend npm run preflight`。
2. 真实浏览器验证首页、进入战场、画布更新、排行榜、返回与移动端。
3. 打包时排除依赖、Git、环境文件和测试产物，确认 Dockerfile 位于包根。
4. 使用既有 `app_id=wangrong-glory-7a1973a05ec3` 发布新版本并轮询到 online。
5. 在固定 URL 上重复桌面与移动端冒烟测试。
