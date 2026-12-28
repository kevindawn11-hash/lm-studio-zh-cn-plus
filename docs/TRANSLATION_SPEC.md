# 翻译规范（必须严格遵守）

## 任务
把 LM Studio 开发者文档的英文 Markdown 翻译成简体中文。

## 核心原则

1. **代码块绝对不翻译**。所有 ``` 围起来的代码原样保留，包括注释也不要动。
2. **行内代码 `xxx` 不翻译**，原样保留（如 `lms server start`、`/v0/chat/completions`）。
3. **链接 URL 不翻译**。`[文字](/docs/xxx)` 只翻译方括号里的文字，括号里的路径原样保留。
4. **图片、HTML 标签保持原样**（如 `<details>`、`<summary>`、`<img>`）。
5. **表格结构保持**，只翻译表头和单元格里的说明文字。
6. **标题层级保持**（# 的数量不变）。

## 术语对照（必须统一使用）

| 英文 | 中文 |
|---|---|
| model | 模型 |
| load / unload a model | 加载 / 卸载模型 |
| endpoint | 接口 |
| API | API（不译） |
| server | 服务器 |
| local server | 本地服务器 |
| chat | 聊天 |
| completion | 补全 |
| prediction | 推理 |
| token | token（不译） |
| context length | 上下文长度 |
| streaming | 流式传输 |
| tool use / function calling | 工具调用 / 函数调用 |
| structured output | 结构化输出 |
| embedding | 嵌入 |
| tokenization | 分词 |
| inference | 推理 |
| daemon | 守护进程 |
| headless | 无界面（headless） |
| authentication | 认证 |
| API key | API 密钥 |
| request / response | 请求 / 响应 |
| parameter | 参数 |
| configuration / config | 配置 |
| preset | 预设 |
| prompt | 提示词 |
| system prompt | 系统提示词 |
| temperature | 温度 |
| GPU offload | GPU 卸载层数 |
| quantization | 量化 |
| runtime | 运行时 |
| plugin | 插件 |
| generator | 生成器 |
| SDK | SDK（不译） |
| TypeScript / Python / CLI | 不译 |
| LM Studio / llmster / lms | 不译（产品名/命令名） |

## 语气要求

- 用「你」不用「您」
- 陈述句直接说事，不要「请注意」「值得一提的是」这类废话
- 技术文档口吻，准确优先于流畅
- 保留原文的警告/提示语义（如 **Note:**、**Warning:** 译为 **注意：**、**警告：**）

## 输出格式

对每篇文章，输出严格的 JSON，不要有任何额外文字、不要用 markdown 代码围栏包裹：

```
{"route":"原始route","title":"中文标题","description":"中文描述","prettyName":"中文短名","content":"翻译后的完整 Markdown"}
```

注意：
- `content` 里的换行必须转义成 `\n`
- 双引号必须转义成 `\"`
- 整个 JSON 必须能被 `JSON.parse()` 解析
