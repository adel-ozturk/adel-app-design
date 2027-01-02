# adel-app-design

Apple HIG & Liquid Glass design system, zero-dependency vanilla JS runtime, scaffold scripts, and reusable agent skill (Claude Code & Antigravity) for focused web apps, study trainers, dashboards, and PWAs.

## Quick Start

### Install as a Skill

**Antigravity:**
```powershell
git clone https://github.com/adel-ozturk/adel-app-design.git C:\Dev\adel-app-design
New-Item -ItemType Junction -Path "$env:USERPROFILE\.gemini\config\skills\adel-app-design" -Target "C:\Dev\adel-app-design"
```

**Claude Code:**
```powershell
git clone https://github.com/adel-ozturk/adel-app-design.git C:\Dev\adel-app-design
New-Item -ItemType Junction -Path "$env:USERPROFILE\.claude\skills\adel-app-design" -Target "C:\Dev\adel-app-design"
```
*(On macOS/Linux use `ln -s /path/to/adel-app-design ~/.claude/skills/adel-app-design`.)*

### Scaffold a New App

```powershell
# Multi-file PWA (default, German; add --lang en for English)
node scripts/create-app.mjs C:\Dev\my-app --name "My App" --mode multi

# Single shareable HTML file in English (~200 KB standalone with full tokens, shell, runtime & icons inlined; zero external requests)
node scripts/create-app.mjs C:\Dev\my-tracker --name "Habit Tracker" --mode single --lang en

# React / Vite starter shell
node scripts/create-app.mjs C:\Dev\my-react-app --name "My React App" --mode react

# Existing project safety flags (create-app stops on conflicts by default)
node scripts/create-app.mjs C:\Dev\existing-app --name "My App" --mode react --skip-existing
node scripts/create-app.mjs C:\Dev\existing-app --name "My App" --mode multi --force
```

### Verify an App or the Design System

```powershell
npm test                                                  # syntax + contrast + unit + scripts + real-browser tests
node scripts/sync-precache.mjs path/to/app                # refresh sw.js offline file list (add --check to verify)
node scripts/check-contrast.mjs path/to/styles/tokens.css # check a custom app's tokens
node scripts/check-app.mjs path/to/app --screenshots out  # headless Chrome check (all views + offline + screenshots)
node scripts/bundle-single-file.mjs src/index.html index.html --no-sw
```

## Documentation

- [SKILL.md](SKILL.md) — 6-step workflow for agents
- [references/components.md](references/components.md) — copy-paste HTML catalog + approved MIT inline icons
- [references/patterns.md](references/patterns.md) — learning trainer, dashboard, settings, backup, and >5-section nav patterns
- [references/react.md](references/react.md) — React `useTheme`, `SegmentedControl`, and `AppShell` components
- [references/pwa.md](references/pwa.md) — manifest, icons, offline page, safe multi-app SW rules, and minimum browsers
- [references/API.md](references/API.md) — `theme-init.js`, `AdelTheme`, `AdelMotion`, and `sw-template.js` reference
- [references/DESIGN.md](references/DESIGN.md) — visual tokens and design rationale
- [demo/index.html](demo/index.html) — live interactive demo
- [CHANGELOG.md](CHANGELOG.md) — versioned release notes

## Minimum Browser Support

Chrome / Edge **123+**, Firefox **120+**, Safari / iOS Safari **17.5+**.

## License

[MIT](LICENSE)
