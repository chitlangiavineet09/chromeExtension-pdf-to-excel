# Project Structure

## Current Structure

```
ChromeExtention-PdfToExcel/
├── 📄 manifest.json          # Chrome extension manifest (MUST be in root)
├── 📄 popup.html             # Extension popup entry (MUST be in root)
├── 📄 package.json           # Node.js dependencies
├── 📄 vite.config.ts         # Vite build configuration
├── 📄 tsconfig.json          # TypeScript config
├── 📄 tsconfig.node.json     # TypeScript config for Node files
├── 📄 tailwind.config.js     # Tailwind CSS config
├── 📄 postcss.config.js      # PostCSS config
├── 📄 .gitignore             # Git ignore rules
├── 📄 README.md              # Project documentation
│
├── 📁 src/                   # Source code
│   └── 📁 popup/             # Popup UI components
│       ├── Popup.tsx         # Main popup component
│       ├── main.tsx          # React entry point
│       └── index.css         # Styles (Tailwind)
│
├── 📁 icons/                 # Extension icons (referenced by manifest)
│   └── README.md             # Icons documentation
│
├── 📁 dist/                  # Build output (generated, not in git)
│
└── 📁 api/                   # Backend (Next.js) - Will be created in Phase 3
    └── (to be created)
```

## Why Some Files Are in Root?

**Chrome Extension Requirements:**
- `manifest.json` - Chrome requires this in the root directory
- `popup.html` - Referenced directly by manifest, typically in root
- `icons/` - Referenced by manifest with relative path `icons/icon16.png`

**Standard Practice:**
- Config files (`vite.config.ts`, `tsconfig.json`, etc.) are commonly kept in root for easy access
- `package.json` is always in root (Node.js standard)

## Future Structure (After All Phases)

```
ChromeExtention-PdfToExcel/
├── 📄 manifest.json
├── 📄 popup.html
├── 📄 package.json
├── 📄 vite.config.ts
├── 📄 tsconfig.json
├── 📄 tailwind.config.js
├── 📄 postcss.config.js
│
├── 📁 src/                   # Extension source
│   ├── 📁 popup/
│   ├── 📁 components/        # Phase 2+
│   ├── 📁 hooks/             # Phase 7+
│   └── 📁 utils/             # Phase 2+
│
├── 📁 icons/
│
├── 📁 api/                   # Backend (Phase 3+)
│   ├── 📄 package.json
│   ├── 📄 next.config.js
│   ├── 📁 app/
│   │   └── 📁 api/
│   │       ├── health/       # Phase 3
│   │       ├── ocr/          # Phase 4
│   │       ├── map/          # Phase 5
│   │       ├── generate-excel/# Phase 6
│   │       └── convert/      # Phase 7
│   └── 📁 lib/
│       ├── ocr.ts            # Phase 4
│       ├── llm.ts            # Phase 5
│       └── excel.ts          # Phase 6
│
└── 📁 dist/                  # Build output
```

## Alternative: Organized Structure (Optional)

If you prefer a more organized structure, we could:

1. **Move config files to `config/`** (requires updating all references)
2. **Move icons to `public/icons/`** (requires updating manifest.json)
3. **Keep source in `src/`** (already done ✅)

However, this would require:
- Updating `vite.config.ts` paths
- Updating `manifest.json` icon paths
- Updating `tailwind.config.js` content paths
- More complex build configuration

**Recommendation:** Keep current structure (standard for Chrome extensions) unless you have specific organizational preferences.
