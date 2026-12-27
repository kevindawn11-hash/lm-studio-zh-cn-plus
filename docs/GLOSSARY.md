# 术语表

本项目中文翻译遵循的术语规范。贡献词条时请参考。

## 核心术语

| English | 中文 | 说明 |
|---|---|---|
| Model | 模型 | |
| LLM | LLM | 保留英文，中文圈通用 |
| Inference | 推理 | |
| Prediction | 预测 | 指一次生成 |
| Generation | 生成 | |
| Context Length | 上下文长度 | 模型一次能处理的 token 数 |
| Token | token 或 Token | 视语境，句中使用小写 |
| Prompt | 提示词 | |
| System Prompt | 系统提示词 | |
| Template | 模板 | |
| Chat Template | 对话模板 | |
| KV Cache | KV 缓存 | |
| Quantization | 量化 | |
| Q4_K_M / Q8_0 / etc | 保持原样 | 量化格式标识 |
| GGUF / MLX / ONNX | 保持原样 | 模型格式 |
| GPU Offload | GPU 卸载 / GPU 加速层数 | |
| CPU Threads | CPU 线程 | |
| Batch Size | 批处理大小 | |
| Flash Attention | Flash Attention | 保留英文，技术专名 |
| MoE (Mixture of Experts) | MoE 专家层 | 首次出现可加括注 |
| Reasoning | 推理 | 指思考过程 |
| Reasoning Budget | 推理预算 | 思考模式的 token 上限 |
| Speculative Decoding | 投机解码 | |
| Draft Model | 草稿模型 | |
| AutoFit | 自动适配 | LM Studio 的自动配置功能 |
| Guardrails | 加载守卫 / 保护机制 | 防止加载超出内存的模型 |
| Checkpoint | 检查点 | |
| Runtime | 运行时 | |
| Engine | 引擎 | |
| Framework | 框架 | |
| Extension Pack | 扩展包 | |
| Plugin | 插件 | |
| Endpoint | 端点 | API 端点 |
| API Key | API 密钥 | |
| CORS | CORS | 保留英文 |
| MCP | MCP | Model Context Protocol |
| WSL | WSL | Windows Subsystem for Linux |
| JIT | JIT 即时加载 | Just-In-Time |
| TTL | TTL | Time To Live |
| Preset | 预设 | |
| Virtual Model | 虚拟模型 | |
| Embedding | 嵌入 | |
| Reranker | 重排序 | |
| Multimodal | 多模态 | |
| Vision | 视觉 | |
| Tool Use | 工具调用 | |
| Function Calling | 函数调用 | |
| Structured Output | 结构化输出 | |

## 品牌名（保留英文）

- LM Studio
- LM Link
- Hugging Face
- OpenAI
- Anthropic
- Claude
- Llama
- Qwen
- Mistral
- Gemma
- GPU / CPU / RAM / VRAM
- Windows / macOS / Linux

## 标点规范

- 中文使用全角标点：`：` `（）` `「」` `，` `。` `？` `！`
- 中英文之间加空格：`使用 LM Studio 加载模型`
- 省略号用 `…`（单字符）而非 `...`
- 数字与中文之间不加空格：`共 3 个` → `共 3 个`（数字前后加空格）
- 引号优先用 `「」`，不用 `""` 或 `''`

## 占位符（绝对不能翻译）

| 占位符 | 说明 |
|---|---|
| `{{value}}` | 通用变量 |
| `{{count}}` | 数量 |
| `{{name}}` | 名称 |
| `{{modelName}}` | 模型名 |
| `{{version}}` | 版本号 |
| `{{percentage}}` | 百分比 |
| `<altOptionKey />` | Alt/Option 键 |
| `<custom-link>...</custom-link>` | 自定义链接组件 |
| `<keyboard-shortcut />` | 快捷键组件 |
| `<model-badge />` | 模型徽章 |
| `<draft/>` `<current/>` | 草稿/当前模型引用 |

## 语气风格

1. **简洁**：能说「清除」就不说「执行清除操作」
2. **自然**：避免「的」堆砌，避免机翻腔
3. **一致**：同一概念全文统一译法
4. **准确**：技术含义不能出错，宁可保留英文也不要乱译
5. **提示类文案**：用「请」「建议」等礼貌用语，但不要过度客气

## 示例对比

| 差 | 好 | 原因 |
|---|---|---|
| 执行模型加载操作 | 加载模型 | 冗长 |
| 您确定要删除这条消息吗？ | 确定删除这条消息？ | 更简洁 |
| 该功能用于… | 此功能用于… | 「该」偏文言 |
| 点击这里 | 点击 | 冗余 |
| 模型正在被加载中 | 模型加载中 | 被动语态冗余 |
