# BioTools

[English](./README.en.md) | 中文

一个现代化的生物信息学工具集合，提供常用的分子生物学计算和参考工具。

## 🔒 隐私优先 / 本地计算

本地工具在浏览器中计算。Mutalyzer、SpliceAI/Pangolin 和 TransVar 将提交的查询发给 BioTools 代理，再由代理转发给所选服务。ManeLoca、DeepHPO、Warfarin 和 FusionDraw 打开各自的网站。提交前的数据去向见表单和[隐私政策](./public/privacy.html)。

## 🚀 快速开始

### 环境要求
- Node.js 20.9 或更高版本
- pnpm 10.7（与 CI 一致）

### 安装与运行
```bash
pnpm install        # 安装依赖
pnpm dev            # 本地开发（http://localhost:3000）
pnpm build          # 生产构建
pnpm start          # 启动生产服务
```

### 质量门禁
```bash
pnpm typecheck      # TypeScript 严格检查
pnpm test           # 单元测试（vitest）
pnpm test:coverage  # 覆盖率报告
pnpm lint           # ESLint
```

### 2.5.1 生产回归

中文目录为 `/`，英文目录为 `/en`。工具内切换语言时保留当前输入。后续导航使用所选语言的地址。详见[变更记录与部署说明](./CHANGELOG.md)。

先运行 `pnpm build`，然后运行以下检查。浏览器测试需要 Python 3.10+、`websocket-client` 和 Chrome、Chromium 或 Edge，可用 `BROWSER_BIN` 指定浏览器路径。

```bash
pnpm check:seo
pnpm check:size
pnpm check:browser
```

## 🛠️ 技术栈

- **框架**: Next.js 16（Turbopack）
- **语言**: TypeScript 5（strict 模式 + `tsc --noEmit` CI gate）
- **UI**: Tailwind CSS v4 + Radix UI + next-themes（含暗黑模式）
- **测试**: Vitest
- **部署**: Vercel

## 🤝 需求

如需要新的功能，请在 [Issues](https://github.com/pzweuj/biotools/issues) 中提出。我们欢迎任何形式的贡献！

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

---

如果这个项目对你有帮助，请给它一个 ⭐️！
