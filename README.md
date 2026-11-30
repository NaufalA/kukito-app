# Kukito! 🤌 — Smart Kitchen & Recipe AI

A mobile-first, offline-ready Progressive Web App (PWA) built with **React 19, TypeScript, Tailwind CSS v4, and Vite**. Kukito empowers home cooks to manage kitchen inventory, track equipment, chat with an integrated Google Gemini AI Chef to generate recipes tailored to what's in stock, cook with an editable ingredient deduction and undo system, sync the whole kitchen between devices via JSON export/import, and share individual recipes device-to-device through the OS share sheet.

---

## 🌟 Key Features

### 🥫 1. Pantry & Stock Management
- **Categorized Inventory**: Produce, Dairy & Eggs, Meat & Seafood, Pantry & Grains, Spices & Seasonings, Condiments & Oils, and Frozen.
- **Tactile Quick Steppers**: One-tap `+` / `-` buttons to adjust quantities without opening forms.
- **Low-Stock Alerts**: Visual threshold badges alerting when staples need restocking.
- **Instant Search & Category Pills**: Fast real-time filtering with live counts.

### 🍳 2. Kitchen Tools & Equipment Tracker
- Track cookware, small appliances, prep tools, and baking equipment.
- Instant toggles between **"Ready"** and **"Inactive"**.
- Kukito AI checks tool readiness before recommending recipes requiring specific equipment.

### 🤖 3. AI Chef Assistant (Google Gemini + Offline Fallback)
- **Context Injection**: Automatically injects live in-stock ingredients and available gear into prompts.
- **Dual Engine**:
  - **Live Gemini API**: Authenticates with your stored key, fetches the available model list (filtered to the `gemini-3.*` family with `generateContent` support), and lets you pick the model in Settings.
  - **Smart Offline Engine**: Instantly generates delicious, valid recipes even without internet or an API key.
- **Quick Prompts**: One-tap suggestions (*"What can I cook right now?"*, *"Quick 15-minute meal"*, *"Healthy high-protein dish"*).
- **Interactive Recipe Cards**: Rendered inline in chat with **"Save Recipe"** and **"Cook & Deduct"** actions.

### 📖 4. Recipe Collection & Stock Matching
- **Match Indicators**: Real-time badges showing *"Ready (All In Stock)"* or missing item counts for every recipe.
- **Recipe Details**: Prep/cook times, difficulty ratings, ingredient checklists, and step-by-step instructions.
- **Share Recipes**: Send any single recipe to another device via the OS share sheet (Quick Share / AirDrop / messaging) or a downloaded `.json` file; the receiver previews it before adding — documented in [`docs/recipe-sharing.md`](docs/recipe-sharing.md).

### ⏱️ 5. Interactive Cooking Mode
- Step-by-step checkable progress list.
- Built-in kitchen timer with fast `+3m`, `+5m`, and `+10m` quick add buttons.
- Seamless transition to ingredient deduction upon finishing.

### 🔄 6. Editable Ingredient Deduction & One-Click Undo
- Displays all recipe ingredients matched against live inventory.
- **Custom Deductions**: Adjust amounts with `+` / `-` steppers or direct numeric inputs.
- **Exclude Items**: Toggle checkboxes to skip items (e.g. borrowed ingredients).
- **Live Stock Preview**: Real-time preview of remaining inventory before confirming.
- **One-Click Undo**: Floating toast notification with an instant **Undo** button to roll back accidental deductions.

### 📤 7. Data Sync — Export & Import (PC ↔ Mobile)
- **One-Click Export**: Download your kitchen — ingredients, equipment, recipes, and cooking history — as a single `kukito-export-YYYY-MM-DD.json` file from **Settings → Data Sync**.
- **Safe Import**: A preview step shows the incoming record counts before you choose **Merge** (adds records by `id`, never overwrites existing data) or **Replace** (overwrites all four collections).
- **Validated & Private**: Malformed files are rejected before anything is written; settings and your Gemini API key never leave the device.
- The versioned file format and import rules are documented in [`docs/data-export-import.md`](docs/data-export-import.md).

### 📱 8. 100% Offline Progressive Web App (PWA)
- Full Web App Manifest and Workbox Service Worker caching.
- Installable directly to the home screen on Android, iOS, and Desktop as a standalone app.

---

## 🛠️ Tech Stack & Open-Source Compliance

All libraries and assets used in Kukito! are 100% free and open-source for commercial and personal use:

| Component | Technology | License |
| :--- | :--- | :--- |
| **Framework** | React 19 (`react`, `react-dom`) | MIT |
| **Language** | TypeScript 5.x | Apache 2.0 |
| **Build Tool** | Vite 8.x | MIT |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) | MIT |
| **Icons** | Lucide React | ISC |
| **Offline PWA** | `vite-plugin-pwa` + Workbox | MIT |
| **Typography** | Plus Jakarta Sans | SIL Open Font License 1.1 |

---

## 📂 Project Structure

```text
kukito-app/
├── AGENTS.md                    # Repository rules & AI agent workflow
├── docs/
│   ├── data-export-import.md    # Data export/import behavior & file format reference
│   ├── recipe-sharing.md        # Single-recipe share-sheet behavior & payload reference
│   └── decisions/
│       ├── 0001-versioned-json-envelope.md  # ADR: versioned JSON export envelope
│       └── 0002-share-sheet-file-transfer.md  # ADR: share-sheet recipe transfer
├── src/
│   ├── components/
│   │   ├── ai/                  # AI Chef chat interface & recipe cards
│   │   ├── common/              # Header, BottomNav, Toast notifications
│   │   ├── equipment/           # Equipment cards and modal
│   │   ├── onboarding/          # 3-step interactive setup wizard
│   │   ├── pantry/              # Ingredient cards, modals, category filters
│   │   ├── recipes/             # Recipe collection, detail, cooking guide, deduction
│   │   └── settings/            # API key & model setup, data sync, reset
│   ├── services/
│   │   ├── gemini.ts            # Google Gemini API client & offline generator
│   │   ├── export.ts            # Export envelope, import validation, merge/replace
│   │   ├── recipeShare.ts       # Single-recipe share payload, parse/validate, share sheet
│   │   └── storage.ts           # Typed localStorage persistence
│   ├── types/
│   │   ├── index.ts             # Core data models (Ingredient, Equipment, DeductionRecord, …)
│   │   ├── recipe.ts / equipment.ts / gemini.ts  # Feature models & Gemini response schema
│   │   └── dtos/                # Gemini API DTOs
│   ├── App.tsx                  # Main application shell & tab routing
│   ├── index.css                # Tailwind CSS v4 styling
│   └── main.tsx                 # React DOM root
├── index.html                   # HTML entry point & PWA meta
├── package.json
├── tsconfig.json
└── vite.config.ts               # Vite configuration with PWA plugin
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [npm](https://www.npmjs.com/)

### Installation
```bash
# Clone the repository
git clone <repository-url>
cd kukito-app

# Install dependencies
npm install
```

### Development
Start the local Vite development server:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Building for Production
```bash
npm run build
```
Preview the production build locally:
```bash
npm run preview
```

---

## 🌿 Git Branching Strategy

- **`main`**: Production-ready, stable releases. Implementation work is not committed directly to `main`; it arrives through a Pull Request.
- **`feature/<task-name>`**: One branch per implementation task, created from `main`.

Implementation workflow:

1. Create `feature/<task-name>` from the current `main` before starting.
2. Commit the implementation on that feature branch.
3. Push the branch and open a Pull Request targeting `main` when the task is complete.
4. The human developer reviews and merges the Pull Request.

A feature branch is scoped to one task from `.ai/tasks/`. Unrelated work gets its own branch.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
