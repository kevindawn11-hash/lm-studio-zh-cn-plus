# -*- coding: utf-8 -*-
"""
为插件 README 顶部插入中文译文，原英文完整保留在下方。
幂等：重复运行不会重复插入。
"""
import io
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

START = '<!-- ===== 中文译文开始（自动生成，勿手改） ===== -->'
END = '<!-- ===== 中文译文结束 ===== -->'

PLUGINS = os.path.expanduser(r'~\.lmstudio\extensions\plugins\lmstudio')

TRANSLATIONS = {
    'js-code-sandbox': """# JavaScript/TypeScript 代码沙箱

让 LLM 能够在沙箱环境中通过 Deno 运行 JavaScript/TypeScript 代码。

### 开发

源代码位于 `src/` 目录。开发调试时，可以用下面的命令以开发模式运行插件：

```bash
lms dev
```
""",
    'rag-v1': """# LM Studio 插件脚手架

欢迎使用你的新项目！这个脚手架是用 TypeScript 构建 LM Studio 插件的起点。

## 快速开始

### 开发

源代码位于 `src/` 目录。开发调试时，可以用下面的命令以开发模式运行插件：

```bash
lms dev
```

### 发布

要把插件分享给社区，可以发布到 LM Studio Hub：

```bash
lms push
```

同一条命令也可以用来更新已发布的插件。

### 社区与帮助

- [lmstudio-js GitHub](https://github.com/lmstudio-ai/lmstudio-js)
- [官方文档](https://lmstudio.ai/docs)
- [Discord 社区](https://discord.gg/6Q7Xn6MRVS)
- [Twitter](https://twitter.com/LMStudioAI)
""",
}


def build_block(zh_md: str) -> str:
    return (
        f"{START}\n"
        f"> 📖 **中文译文**（英文原文见下方，便于对照原意）\n\n"
        f"{zh_md.strip()}\n\n"
        f"---\n\n"
        f"> ⬇️ **以下为英文原文**\n\n"
        f"{END}\n"
    )


def process(plugin: str, zh_md: str) -> None:
    path = os.path.join(PLUGINS, plugin, 'README.md')
    if not os.path.isfile(path):
        print(f'  ✗ 不存在: {path}')
        return
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()

    # 先移除旧的译文块（幂等）
    if START in content and END in content:
        s = content.index(START)
        e = content.index(END) + len(END)
        content = content[:s] + content[e:].lstrip('\n')

    block = build_block(zh_md)
    new_content = block + '\n' + content
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(new_content)
    print(f'  ✓ 已汉化: {plugin}/README.md  ({len(content)} -> {len(new_content)} 字符)')


def main() -> None:
    print('=== 为插件 README 插入中文译文 ===')
    for plugin, zh in TRANSLATIONS.items():
        process(plugin, zh)
    print('完成')


if __name__ == '__main__':
    main()
