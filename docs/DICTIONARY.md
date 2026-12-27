# 词典说明

## 文件结构

`dict/zh-CN.json` 是纯 JSON 文件，分三部分：

```jsonc
{
  "ui": {
    // 精确匹配：完整文本节点必须一模一样才替换
    "Model Server": "模型服务器",
    "Cancel": "取消"
  },

  "phrases": {
    // 短语匹配：完整句子才匹配（和 ui 类似，语义分类用）
    "Select a model to load": "选择要加载的模型"
  },

  "_regex": [
    // 正则匹配：处理带变量的动态文本
    {
      "pattern": "^Thought for ([\\d\\.]+) seconds?$",
      "replace": "思考用时 $1 秒"
    }
  ]
}
```

## 三种匹配方式的选择

| 场景 | 用哪种 | 例子 |
|---|---|---|
| 固定单词/短标签 | `ui` | `"Cancel": "取消"` |
| 固定完整句子 | `phrases` | `"Press Ctrl + L to load a model": "按 Ctrl + L 加载模型"` |
| 带变量/数字的文本 | `_regex` | `"^Update (\\d+) MB$"` → `"更新 $1 MB"` |

## 添加新词条

### 1. 找到要翻译的英文

启动 LM Studio，按 `Ctrl + Shift + I` 打开开发者工具：
- 用元素选择器点你要翻译的英文
- 看它是不是一个完整的文本节点

### 2. 编辑词典

用任何文本编辑器打开 `dict/zh-CN.json`：

```json
{
  "ui": {
    "Existing Translation": "已有翻译",
    "Your New English Text": "你的中文翻译"
  }
}
```

**注意**：
- 加逗号分隔（最后一条不用逗号）
- 保持 JSON 语法合法（可以用 `node -e "JSON.parse(...)"` 验证）

### 3. 重新安装

```powershell
powershell -ExecutionPolicy Bypass -File scripts\install.ps1
```

## 正则规则写法

正则的 `pattern` 是 JavaScript 正则表达式，`replace` 中用 `$1`、`$2` 引用捕获组。

### 例子

**带数字的文本：**
```json
{ "pattern": "^Thought for ([\\d\\.]+) seconds?$", "replace": "思考用时 $1 秒" }
```
- `Thought for 7.17 seconds` → `思考用时 7.17 秒`
- `Thought for 1 second` → `思考用时 1 秒`

**带单位的文本：**
```json
{ "pattern": "^Update (\\d+(?:\\.\\d+)? ?(?:MB|KB|GB))$", "replace": "更新 $1" }
```
- `Update 9.02 MB` → `更新 9.02 MB`

**带括号的文本：**
```json
{ "pattern": "^(\\d+\\.\\d+\\.\\d+) - Release notes$", "replace": "$1 - 发布说明" }
```
- `2.90.0 - Release notes` → `2.90.0 - 发布说明`

### 注意事项

1. **转义**：JSON 里的反斜杠要双写。正则 `\d` 在 JSON 里写成 `\\d`
2. **锚点**：用 `^` 和 `$` 限定整行匹配，避免误伤
3. **保守**：宁可匹配不上，也不要写得太宽泛导致误替换
4. **测试**：改完可以用 Node 测一下：
   ```bash
   node -e "const r = /^Thought for ([\d\.]+) seconds?$/; console.log('Thought for 7.17 seconds'.replace(r, '思考用时 \$1 秒'))"
   ```

## 常见问题

### 为什么有些英文加进词典了还是没变？

可能原因：

1. **不是完整文本节点** — 英文被拆分在多个元素里（如 `<span>Model</span><span>Server</span>`），单条规则匹配不到
2. **React 动态渲染** — 文本在脚本注入后才出现，但 MutationObserver 应该能捕获
3. **在 iframe 里** — 某些组件可能在独立 iframe 中，脚本覆盖不到

### 键名大小写问题

JSON 的键名**区分大小写**。`New` 和 `NEW` 是两条不同的词条。

如果同一个词有多种大小写形式，都要单独写：
```json
{
  "New": "新建",
  "NEW": "新"
}
```

### 支持多行文本吗？

支持。JSON 里用 `\n` 表示换行：
```json
{ "some.multiline.key": "第一行\n\n第二行" }
```

### 词典太大会不会影响性能？

不会。481 条词条的 JSON 约 19KB，压缩后 5KB 左右。脚本只做一次初始扫描 + MutationObserver 增量扫描，对性能影响可以忽略。

## 贡献词条

欢迎提交 PR，但请确保：

1. 译文符合 [术语表](GLOSSARY.md) 规范
2. 用词自然，不要机翻腔
3. 占位符（`{{xxx}}`、`<xxx />`）原样保留
4. 品牌名保留英文
5. 在 PR 描述里说明词条来源（哪个界面的哪个位置）
6. 如果有截图更好
