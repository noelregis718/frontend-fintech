# Ankfin – Personal CFO 

A lightweight React app that showcases a Personal CFO experience: AI assistant, cash‑flow insights, smart automations, bills & auto‑pay, goals, marketplace, and receipt OCR.

## Tech Stack
- React 18 (Create React App)
- Tailwind CSS (utility classes already wired)
- Framer Motion (micro‑interactions)
- Lucide Icons
- date‑fns
- Tesseract.js (client‑side OCR for the Receipt Capture page)

## Getting Started
1. Prerequisites
   - Node 18+ and npm 9+
2. Install dependencies
```
npm install
```
3. Start the dev server
```
npm start
```
4. Build for production
```
npm run build
```

If you change or add dependencies (like Tesseract), restart the dev server after `npm install`.

## App Structure
```
src/
  components/
    dashboard/        # Hero, Insights, Automations, etc.
    ui/               # Reusable UI primitives (button, input, select, switch, card, sidebar, ...)
  entities/           # Mock entities & in‑memory/localStorage persistence
  integrations/       # Core integrations (Tesseract OCR, mock LLM)
  Pages/              # Route pages (Dashboard, Chat, CashFlow, Bills, Goals, Marketplace, Receipts)
  Layout.js           # Sidebar + Shell
  index.js / App.js   # App entry
```

## Features Overview
- Sidebar with active page highlight (purple “pill”) and compact spacing
- Dashboard hero with greeting and compact toggles
- AI Financial Advisor chat with blue send button
- Cash Flow with timeframe dropdown (7/30/90) and scenarios panel
- Bills & Auto‑Pay with AI scan CTA and compact buttons
- Goals create/edit with grey inputs
- Marketplace with search/filter and empty state
- Receipt Capture with client‑side OCR (Tesseract.js), preview, extracted data form, and recent receipts list

## Receipt OCR (Tesseract.js)
- The OCR runs fully in the browser using `tesseract.js` and parses:
  - vendor_name, amount, date (YYYY‑MM‑DD or MM/DD/YYYY), payment_method (cash/card/digital)
- The extracted data is editable before saving.
- Saved receipts are persisted to `localStorage` (key: `ankfin_receipts`) so they survive refreshes.

Troubleshooting:
- If you see a module‑not‑found error for `tesseract.js`, run `npm install tesseract.js` and restart the dev server.
- If previews don’t show after selecting an image, ensure the file type is PNG/JPG and try again.

## Data & Persistence
- Entities are mocked to keep the app lightweight.
- Receipts use `localStorage` for persistence; other lists are in‑memory mocks.
- To clear saved receipts, run in the browser console:
```
localStorage.removeItem('ankfin_receipts')
```

## Styling Guidelines
- Grey inputs/selects (no yellow focus outlines)
- Blue buttons with white text for primary actions; purple where specified
- Toggles: full‑bleed thumb (no inner gap) when ON

## Scripts
- `npm start` – run dev server
- `npm run build` – production build
- `npm test` – CRA test runner (if enabled)

## Notes
- This codebase is intentionally simple and readable. UI primitives in `src/components/ui` are small and customizable.
- Pages are designed to be “demo‑data friendly” so you can incrementally replace mocks with real APIs.

---
Maintained for demonstration and iteration purposes.
