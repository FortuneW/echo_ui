# 贡献指南

感谢您对 EchoUI 项目的关注！我们欢迎所有形式的贡献，包括但不限于：

- 🐛 Bug 报告
- 💡 功能建议
- 📝 文档改进
- 🔧 代码贡献
- 🎨 UI/UX 改进

## 📋 开始之前

在开始贡献之前，请确保：

1. 您已经阅读了 [README.md](README.md) 了解项目的基本信息
2. 您已经安装了所需的前置依赖：
   - Node.js 18+
   - Rust 1.70+
   - npm 或 yarn

## 🚀 快速开始

### 设置开发环境

```bash
# 克隆项目
git clone https://github.com/FortuneW/echo_ui.git
cd echo_ui

# 安装依赖
npm install

# 运行开发环境
npm run tauri dev
```

### 项目结构概览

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
├── public/               # 静态资源
├── index.html           # HTML 入口文件
├── vite.config.ts       # Vite 配置
└── package.json         # Node.js 依赖配置
```

## 🤝 贡献流程

### 1. Fork 项目

点击 GitHub 页面右上角的 "Fork" 按钮，将项目 fork 到您的账户下。

### 2. 创建分支

```bash
# 创建并切换到新分支
git checkout -b feature/your-feature-name

# 或者修复 bug
git checkout -b fix/your-bug-fix
```

### 3. 进行更改

- 前端更改：修改 `src/` 目录下的文件
- 后端更改：修改 `src-tauri/src/` 目录下的文件
- 配置更改：修改相应的配置文件

### 4. 测试您的更改

```bash
# 运行测试
npm run test

# 如果有 lint 检查
npm run lint

# 确保 build 成功
npm run build
```

### 5. 提交更改

```bash
# 添加更改
git add .

# 提交更改（请使用有意义的提交信息）
git commit -m "feat: add new feature description"
```

我们的提交信息遵循 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

- `feat:` 新功能
- `fix:` 修复 bug
- `docs:` 文档更新
- `style:` 代码格式（不影响功能）
- `refactor:` 代码重构
- `test:` 添加或修改测试
- `chore:` 构建过程或辅助工具的变动

### 6. 推送分支

```bash
git push origin feature/your-feature-name
```

### 7. 创建 Pull Request

1. 访问您 fork 的项目页面
2. 点击 "New Pull Request" 按钮
3. 填写 PR 模板中的信息
4. 等待代码审查

## 📝 代码规范

### 前端 (TypeScript/React)

- 使用 TypeScript 进行类型检查
- 使用函数组件和 Hooks
- 遵循 React 最佳实践
- 使用有意义的变量和函数名
- 添加适当的注释

### 后端 (Rust)

- 遵循 Rust 官方代码风格
- 使用 `cargo fmt` 格式化代码
- 使用 `cargo clippy` 检查代码
- 处理所有可能的错误情况
- 编写单元测试（如果适用）

### 通用规范

- 保持代码简洁和可读性
- 避免不必要的复杂性
- 遵循现有的代码风格
- 更新相关文档

## 🐛 报告 Bug

如果您发现了 bug，请：

1. 检查是否已有相关的 issue
2. 如果没有，创建新的 issue
3. 提供详细的信息：
   - 操作系统
   - 应用版本
   - 复现步骤
   - 期望行为
   - 实际行为
   - 相关日志或截图

## 💡 提出功能建议

如果您有功能建议，请：

1. 检查是否已有相关的 issue
2. 如果没有，创建新的 issue
3. 详细描述：
   - 功能描述
   - 使用场景
   - 实现建议（如果有）

## 📖 文档贡献

我们欢迎文档贡献，包括：

- 改进 README.md
- 添加 API 文档
- 创建使用教程
- 翻译文档

## 🔍 代码审查

所有 PR 都需要通过代码审查：

1. 自动化检查（CI/CD）
2. 至少一位维护者的审查
3. 所有讨论必须解决
4. 确保测试通过

## 📦 发布流程

发布流程由维护者负责：

1. 更新版本号
2. 更新 CHANGELOG
3. 创建 Git 标签
4. 构建和发布二进制文件

## 🙏 致谢

感谢所有为 EchoUI 项目做出贡献的开发者！

## 📞 联系方式

如果您有任何问题，可以通过以下方式联系我们：

- 创建 GitHub Issue
- 邮箱：newnewboy@163.com

---

再次感谢您的贡献！🎉