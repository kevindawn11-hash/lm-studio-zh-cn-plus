# 安装指南

## 系统要求

- **操作系统**：Windows 10/11（已在 Windows 11 24H2 测试）
- **LM Studio**：0.4.x（已在 0.4.32 测试）
- **Node.js**：18.0 或更高版本
- **权限**：需要写入 LM Studio 安装目录的权限（通常在 `C:\Program Files` 或 `D:\Program Files(x86)` 下，可能需要管理员权限）

## 安装前准备

### 1. 安装 Node.js

如果还没装 Node.js：

1. 访问 https://nodejs.org
2. 下载 LTS 版本（推荐 20.x 或更高）
3. 双击安装，一路默认即可
4. 安装完成后打开 PowerShell，输入 `node --version` 验证

### 2. 完全退出 LM Studio

**这一步很重要**，否则会安装失败。

- 关闭 LM Studio 主窗口
- **右键点击系统托盘（任务栏右下角）的 LM Studio 图标 → 退出**
- 打开任务管理器，确认没有 `LM Studio.exe` 进程

### 3. 下载本项目

**方式一：git clone**
```bash
git clone https://github.com/kevindawn11-hash/lm-studio-zh-cn-plus.git
```

**方式二：下载 ZIP**
- 在 GitHub 页面点 `Code` → `Download ZIP`
- 解压到任意目录

## 安装

### 自动安装（推荐）

打开 PowerShell，进入项目目录：

```powershell
cd 项目所在目录
powershell -ExecutionPolicy Bypass -File scripts\install.ps1
```

脚本会自动：
1. 检查 Node.js
2. 检查 LM Studio 是否已退出
3. 查找 LM Studio 安装目录
4. 备份原始文件
5. 注入汉化脚本
6. 清理缓存

### 手动指定安装路径

如果自动查找失败（比如装在非标准位置），可以手动指定：

```powershell
node scripts\build.js --app "D:\Program Files(x86)\LM Studio"
```

### 只检查不安装

想先看看会做什么改动：

```powershell
node scripts\build.js --dry-run
```

## 验证安装

1. 启动 LM Studio
2. 看侧边栏：应该显示「聊天」「模型服务器」「模型库」「模型搜索」
3. 打开设置 → 通用：大部分选项应该是中文

如果侧边栏还是英文，说明安装没生效，见下方排查。

## 卸载

```powershell
powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1
```

或者手动：
1. 打开 LM Studio 的 `index.html`
2. 找到 `/* === LM Studio zh-CN Plus === */` 和 `/* === End LM Studio zh-CN Plus === */` 之间的内容
3. 整段删除
4. 重启 LM Studio

## 排查问题

### 提示「未找到 LM Studio 安装目录」

手动指定路径：
```powershell
node scripts\build.js --app "你的LM Studio安装路径"
```

常见路径：
- `C:\Program Files\LM Studio`
- `C:\Program Files (x86)\LM Studio`
- `D:\Program Files(x86)\LM Studio`

### 提示「LM Studio 正在运行」

必须完全退出，包括：
- 主窗口
- 托盘图标（右键 → 退出）
- 任务管理器里的残留进程

### 安装成功但界面没变化

1. **清理缓存**：删除 `%APPDATA%\LM Studio\Code Cache` 和 `%APPDATA%\LM Studio\GPUCache` 文件夹
2. **完全重启 LM Studio**
3. 确认 LM Studio 的语言设置是「简体中文」

### 界面出现异常或白屏

1. 立即卸载：
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1
   ```
2. 或者手动恢复备份：把 `index.html.zh-cn-plus.bak` 重命名回 `index.html`
3. 如果还不行，重新安装 LM Studio

### LM Studio 更新后汉化失效

这是正常现象。LM Studio 升级会覆盖 `index.html`，需要重新运行安装脚本。

## 高级：自定义词典

见 [词典说明](DICTIONARY.md)

## 反馈

如果遇到问题，请在 GitHub Issues 反馈，附上：
- Windows 版本
- LM Studio 版本
- 错误信息截图
- 安装脚本的完整输出
