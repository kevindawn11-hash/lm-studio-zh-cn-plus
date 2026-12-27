# LM Studio 简体中文增强包

> 为 [LM Studio](https://lmstudio.ai) 补充官方未覆盖的中文界面翻译
>
> **非官方项目** · 仅供个人学习与本地使用 · 不包含任何 LM Studio 程序文件

---

## 这是什么

LM Studio 官方提供了简体中文（Beta），但**只覆盖了一部分界面**。大量硬编码在程序里的文案（侧边栏、按钮、设置页、服务器页面等）仍是英文。

本项目提供：

- **481 条中文词条**，覆盖官方 i18n 之外的所有常见界面
- **自动注入脚本**，运行时把英文替换成中文
- **一键安装/卸载**工具
- **完全本地运行**，不联网、不改程序代码逻辑

### 效果

| 位置 | 官方汉化 | 本增强包 |
|---|---|---|
| 侧边栏（模型服务器、模型库等） | ❌ 英文 | ✅ 中文 |
| 设置 → 通用/外观/开发者 | ⚠️ 部分 | ✅ 完整 |
| 模型服务器页 | ❌ 英文 | ✅ 中文 |
| 模型库详情面板 | ❌ 英文 | ✅ 中文 |
| 聊天右键菜单 | ❌ 英文 | ✅ 中文 |
| 运行时报错提示 | ⚠️ 部分 | ✅ 中文 |

---

## 工作原理

```
┌─────────────────────────────────────────┐
│  LM Studio 的 index.html                │
│  ┌───────────────────────────────────┐  │
│  │ 原始脚本（官方代码，不改动）        │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │ ← 注入的汉化脚本（本项目）          │  │
│  │   1. 监听 DOM 变化                  │  │
│  │   2. 查词典匹配英文                 │  │
│  │   3. 替换成中文                     │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

**关键点**：不修改 LM Studio 的任何逻辑代码，只在 `index.html` 末尾追加一个 `<script>` 标签。汉化脚本在运行时查词典替换文本。

---

## 安装

### 前置条件

- Windows（已在 Windows 11 + LM Studio 0.4.32 测试）
- Node.js 18+（[下载](https://nodejs.org)）
- LM Studio 已安装

### 步骤

1. **下载本项目**
   ```bash
   git clone https://github.com/kevindawn11-hash/lm-studio-zh-cn-plus.git
   cd lm-studio-zh-cn-plus
   ```

2. **完全退出 LM Studio**（包括托盘图标）

3. **运行安装脚本**
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/install.ps1
   ```

4. **启动 LM Studio**，界面即为中文

### 手动安装（不信任脚本的话）

1. 打开 `dict/zh-CN.json`，确认内容
2. 用 `scripts/build.js` 生成汉化脚本（需要改一下里面的路径）
3. 把生成的 `<script>` 标签插入 LM Studio 的 `index.html`（位置：`resources\app\.webpack\renderer\index.html`，在 `</body>` 前）

---

## 卸载

```powershell
powershell -ExecutionPolicy Bypass -File scripts/uninstall.ps1
```

或者手动：编辑 `index.html`，删除包含 `LM Studio zh-CN Plus` 标记的那段 `<script>` 标签。

---

## 词典结构

`dict/zh-CN.json` 分三部分：

```jsonc
{
  "ui": {
    // 精确匹配的 UI 词条（单词、短标签）
    "Model Server": "模型服务器",
    "Cancel": "取消"
  },
  "phrases": {
    // 短语匹配（完整句子）
    "Select a model to load": "选择要加载的模型"
  },
  "_regex": [
    // 正则匹配（处理带变量的动态文本）
    { "pattern": "^Thought for ([\\d\\.]+) seconds?$", "replace": "思考用时 $1 秒" }
  ]
}
```

### 添加自己的词条

1. 编辑 `dict/zh-CN.json`
2. 在 `ui` 里加一条：`"Your English Text": "你的中文翻译"`
3. 重新运行安装脚本

**注意**：JSON 的键名区分大小写。`New` 和 `NEW` 是两条不同的词条，都需要单独写。

---

## 已知限制

1. **LM Studio 升级后会失效** — 升级会覆盖 `index.html`，需要重新安装
2. **部分动态文本无法匹配** — React 拼接出的文本（如 `共 {n} 个`）需要正则处理，词典里加 `_regex` 规则
3. **首次渲染可能闪烁** — 脚本在 DOM 加载后运行，极短时间内可能看到英文
4. **只测试过 Windows** — macOS/Linux 理论可用但未验证

---

## 免责声明

- 本项目**不是** LM Studio 官方项目，与 LM Studio 团队无关
- 本项目**不包含** LM Studio 的任何程序文件、安装包或二进制
- 本项目仅提供词典数据和注入脚本，用户在自己的机器上自行运行
- 使用本项目修改软件界面可能违反 LM Studio 的使用条款，**请自行评估风险**
- 仅供个人学习、研究使用，**请勿用于商业用途或二次分发修改后的 LM Studio**

如您是 LM Studio 团队成员并认为本项目有问题，请联系删除。

---

## 词条贡献

欢迎提交 PR 补充词条。请确保：

- 译文符合中文表达习惯，不要机翻腔
- 技术术语参考 [术语表](docs/GLOSSARY.md)
- 保留占位符（如 `{{value}}`、`{{count}}`）不变
- 品牌名保持英文（LM Studio、GPU、MCP、WSL、MLX 等）

---

## 致谢

- [LM Studio](https://lmstudio.ai) — 优秀的本地模型运行工具
- [lmstudio-ai/localization](https://github.com/lmstudio-ai/localization) — 官方翻译仓库，本项目参考了其术语

---

## 许可证

MIT License — 详见 [LICENSE](LICENSE)

词典内容（中文译文）采用 CC0 1.0 公共领域贡献。
