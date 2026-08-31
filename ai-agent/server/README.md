# 🤖 FinBot — Mr Finfit CEO AI Agent

A personal AI chatbot for the CEO that answers questions about the company using **live data from the dashboard backend** (clients, filings, invoices, employees) — plus a **Chrome extension** to summon it on any tab.

```
finfit-agent/
├── server/          → Dashboard backend + AI agent (Node.js + Express + Ollama)
│   ├── index.js     → REST API + /api/chat endpoint
│   ├── agent.js     → FinBot brain (Ollama tool-calling loop)
│   ├── db.js        → Query layer  ← replace this to connect your REAL database
│   └── data.js      → Demo data (12 clients, 20 filings, 15 invoices, 4 employees)
└── extension/       → Chrome side-panel extension (Manifest V3)
```

**How it works:** Extension → `POST /api/chat` → FinBot (Ollama LLM) decides which database tool to call (`search_clients`, `get_revenue_report`, …) → server runs it against the DB → LLM writes the final answer → back to the panel. The model never hallucinates numbers; it always queries the backend.

---

## 🛠 Setup (one time, ~10 min)

### 1. Install requirements
- **Node.js 18+** → https://nodejs.org
- **Ollama** → https://ollama.com/download (free, runs the AI locally)

### 2. Pull an AI model (needs tool-calling support)
```bash
ollama pull qwen2.5:7b
```
> 8 GB+ RAM recommended. Low-end PC? Use `ollama pull qwen2.5:3b` and start the server with `set OLLAMA_MODEL=qwen2.5:3b` (Windows) before `npm start`.

### 3. Start the backend
```bash
cd server
npm install
npm start
```
You should see: `Mr Finfit backend running → http://localhost:3000`

Quick test in a browser: `http://localhost:3000/api/health` → `"ollama":"online"` means everything is connected.

### 4. Load the Chrome extension
1. Open `chrome://extensions`
2. Turn ON **Developer mode** (top-right)
3. Click **Load unpacked** → select the `extension/` folder
4. Click the FinBot icon (or press **Ctrl+Shift+F**) → side panel opens

---

## 💬 Try asking FinBot

- "Give me a company overview"
- "Kitna payment due hai clients se?" *(Hinglish works)*
- "Which GST filings are pending and for whom?"
- "Tell me everything about Ankit Verma"
- "Kaun sa employee sabse zyada clients handle kar raha hai?"

---

## 🔌 Connecting your REAL dashboard database

Everything reads through **`server/db.js`** — 6 functions (`getCompanyOverview`, `searchClients`, `getClientDetails`, `getPendingFilings`, `getRevenueReport`, `getEmployeeReport`). Re-implement them with your real DB (MySQL/Postgres/Mongo) and the bot + API + extension all work unchanged. Delete `data.js` when done.

## ⚙️ Config (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Backend port |
| `OLLAMA_URL` | `http://localhost:11434` | Where Ollama runs |
| `OLLAMA_MODEL` | `qwen2.5:7b` | Which model FinBot uses |

## 🚨 Troubleshooting

| Problem | Fix |
|---|---|
| Panel says "backend offline" | Start the server: `cd server && npm start` |
| "Cannot reach Ollama" | Run `ollama serve` (or just open the Ollama app), then `ollama pull qwen2.5:7b` |
| Bot answers slowly | Normal on CPU. Try the smaller `qwen2.5:3b` model |
| Bot doesn't use tools / gives generic answers | Your model must support tool-calling (qwen2.5, llama3.1, mistral-nemo ✓) |
| Shortcut doesn't work | Set it manually at `chrome://extensions/shortcuts` |

## 🔐 Security note (before real use)
This demo has no login. Before connecting real client data: add an API key check on the server, keep it on `localhost` or behind a VPN, and never expose port 3000 to the internet.

