# EchoUI - Command Output Viewer

EchoUI 是一个基于 Tauri 的桌面应用程序，用于执行命令并实时显示输出。支持 Markdown 渲染、语法高亮和智能滚动。

## 功能特性

- 🚀 **实时命令输出** - 执行命令并实时显示输出
- 📝 **Markdown 渲染** - 支持 Markdown 格式输出，包括代码高亮
- 🎨 **语法高亮** - 使用 remark-highlight 进行代码语法高亮
- 🔄 **智能滚动** - 自动滚动到最新输出，支持手动滚动查看历史
- 🎯 **状态指示** - 顶部状态栏显示命令执行状态（运行中/成功/失败/空闲）
- ⌨️ **快捷键支持** - 按 Esc 键停止命令并退出应用
- 🖱️ **右键禁用** - 防止意外操作

## 技术栈

- **前端**: React + TypeScript + Vite
- **后端**: Rust + Tauri
- **UI 库**: ReactMarkdown + remark-gfm + remark-highlight
- **构建工具**: npm + Cargo

## 快速开始

### 开发环境

```bash
# 安装依赖
npm install

# 开发模式运行
npm run tauri dev
```

### 构建应用

```bash
# 构建应用
npm run tauri build

# 或使用构建脚本
./build.sh
```

## 项目结构

```
echo_ui/
├── src/                    # React 前端代码
│   ├── App.tsx           # 主应用组件
│   ├── main.tsx          # 应用入口
│   └── vite-env.d.ts     # Vite 类型定义
├── src-tauri/            # Rust 后端代码
│   ├── src/
│   │   ├── main.rs      # 主入口
│   │   └── lib.rs       # 库代码
│   ├── Cargo.toml       # Rust 依赖配置
│   └── tauri.conf.json  # Tauri 应用配置
├── index.html           # HTML 入口文件
├── vite.config.ts       # Vite 配置
└── package.json         # Node.js 依赖配置
```

## 使用说明

1. 运行应用后，它会自动执行配置的命令
2. 输出会以 Markdown 格式实时显示
3. 顶部状态栏显示当前执行状态
4. 按 Esc 键可以停止命令并退出应用
5. 输出区域支持自动滚动，也可以手动滚动查看历史

## 开发说明

### 前端特性
- 使用 React Hooks 管理状态
- 支持响应式设计
- Markdown 渲染优化了标题、代码块、链接等样式
- 智能滚动：用户滚动离开底部时停止自动滚动

### 后端特性
- 使用 Tauri 的 CLI 插件执行命令
- 通过事件系统与前端通信
- 支持命令终止和错误处理

## 许可证

MIT
