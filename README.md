# Chalkmark — SOP & Team Training Quiz Hub

> **Built for the Volopay Product & Tech Assignment:** A B2B SaaS business that runs on Claude via MCP, with **zero AI inside the app**.

## How It Works
1. **Claude does the thinking (paid by the customer's Claude plan):** Paste any messy SOP, Slack thread, policy doc, or call notes into Claude. Claude structures the training steps and certification quiz, then calls Chalkmark's Remote MCP server (`/mcp`).
2. **Chalkmark does everything else (zero AI inside):**
   - Stores & versions the playbook in SQLite (`data/chalkmark.db`).
   - Gives managers a full **Web Editor** to tweak steps, passing score, quiz options, and explanations.
   - Hosts a **24/7 Live Learner Portal** (`/p/:slug`) where employees complete training, get graded, and earn verifiable **Certificates of Completion** (`/cert/:certId`).
   - Tracks completion analytics & pass rates in the manager dashboard.

## Demo Credentials
- **Email:** `demo@chalkmark.app`
- **Password:** `volopay2026`
- **Sample Live Learner Portal:** `/p/customer-refund-escalation-sop`

## Connect to Claude (MCP)
Your Remote MCP endpoint is served at:
```
https://<your-app-domain>/mcp
```

### Option A: Claude.ai Custom Connector
1. Open **Claude.ai → Settings → Connectors → Add custom connector**.
2. Name: `Chalkmark`
3. URL: `https://<your-app-domain>/mcp`

### Option B: Claude Desktop (`claude_desktop_config.json`)
```json
{
  "mcpServers": {
    "chalkmark": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://<your-app-domain>/mcp"]
    }
  }
}
```

### Exposed MCP Tools
- `create_playbook` — Create a new SOP playbook + quiz questions
- `list_playbooks` — List playbooks with completion stats and live URLs
- `get_playbook` — Fetch full steps, questions, and learner completions
- `update_playbook` — Update metadata, steps, or quiz questions
- `get_completion_stats` — Fetch pass rate, average score, and issued certificates

## Run Locally
```bash
npm install
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend + MCP: `http://localhost:3001` (`http://localhost:3001/mcp`)

## Production Build & Deploy
```bash
npm run build
npm start
```
Includes `render.yaml` for 1-click deployment on Render (or deploy to Railway / Fly.io with `npm run build` + `npm start`).
