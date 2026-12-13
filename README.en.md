# BioTools

English | [中文](./README.md)

A modern collection of bioinformatics tools providing commonly used molecular biology calculations and reference tools.

## Privacy

Local tools run in your browser. Mutalyzer, SpliceAI/Pangolin, and TransVar send submitted queries through the BioTools proxy to the selected service. ManeLoca, DeepHPO, Warfarin, and FusionDraw open external sites. See the form notices and [privacy policy](./public/privacy.html) for details.

## 🚀 Quick Start

### Requirements
- Node.js 20.9 or higher
- pnpm 10.7 (same as CI)

### Install Dependencies
```bash
pnpm install
```

### Development Mode
```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

### Build for Production
```bash
pnpm build
pnpm start
```

### Production checks for 2.5.0

Chinese and English directories are available at `/` and `/en`. Switching languages within a tool keeps its current input. Subsequent navigation uses localized URLs.

After `pnpm build`, run `pnpm check:seo`, `pnpm check:size` and `pnpm check:browser`. Browser checks use an isolated local profile and require Python 3.10+, `websocket-client` and Chrome, Chromium or Edge. Set `BROWSER_BIN` to override the executable.

The proxy enforces an 8 MiB upstream response limit and a per-instance token bucket. Configure `BIOTOOLS_TRUSTED_CLIENT_HEADER` only behind a trusted edge that overwrites this header with an anonymous client identifier. See [release notes](./CHANGELOG.md) for limits and offline behavior.

## 🛠️ Tech Stack

- **Framework**: Next.js 16
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **Icons**: Lucide React

## 🤝 Request

If you need new features, please submit them in [Issues](https://github.com/pzweuj/biotools/issues). We welcome contributions of all kinds!

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

If this project helps you, please give it a ⭐️!
