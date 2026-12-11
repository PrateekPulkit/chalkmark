# Chalkmark

**Turn messy docs in Claude into live team training & certification quizzes — with zero AI inside.**

- **Live App:** https://chalkmark.onrender.com
- **Live MCP Endpoint:** `https://chalkmark.onrender.com/mcp`
- **Demo Workspace Login:** `demo@chalkmark.app` / `volopay2026` (or use the 1-Click Demo button on the home page)
- **Sample Live Learner Portal:** https://chalkmark.onrender.com/p/customer-refund-escalation-sop

---

## Why Chalkmark exists

Every company has the same messy problem: critical team processes live in scattered Slack threads, Google Docs, call notes, and PDFs. Turning those into actual onboarding or compliance training usually means hours of copy-pasting into an LMS, writing quiz questions by hand, and chasing people to finish them.

Most modern tools solve this by putting an OpenAI or Anthropic key inside their backend and charging you for every token.

**Chalkmark flips that.** Your team already pays for Claude. So Claude does all the reading, thinking, and writing, and sends the finished training playbook straight into Chalkmark over **MCP (Model Context Protocol)**. Chalkmark has **no AI keys, no LLM SDKs, and zero AI cost**. It simply does what a chat window can't:

1. **Keeps the playbook live on the internet** with a clean shareable link (`/p/...`).
2. **Lets a human edit anything** anytime (wording, step order, passing score, quiz choices, explanations).
3. **Serves real employees 24/7** — tracks who read the SOP, grades their quiz, records pass/fail stats, and issues a printable certificate (`/cert/...`).

---

## How it works

```
Messy doc / Slack thread
        │
        ▼
  Claude (your plan) ──▶ structures SOP steps + quiz questions
        │
        ▼  MCP (POST /mcp)
   Chalkmark App     ──▶ saves to SQLite, opens in Manager Editor
        │
        ▼
  Live Learner Link  ──▶ team reads steps, takes quiz, gets certified
```

---

## Try it in 60 seconds

### 1. Open the Manager Dashboard
Head to **https://chalkmark.onrender.com** and click **1-Click Demo Login** (or sign in with `demo@chalkmark.app` / `volopay2026`).

You'll see 4 pre-loaded playbooks across Support, Engineering, Finance, and Sales. Click **Edit & Stats** on any of them to tweak steps, change quiz answers, or inspect learner completions.

### 2. Try the Learner Experience
Open **https://chalkmark.onrender.com/p/customer-refund-escalation-sop**, enter any name and email, step through the SOP, and take the certification quiz. Passing (80%+) generates a verifiable certificate you can print or save as PDF.

---

## Connect Chalkmark to Claude (MCP)

Your remote MCP server is live at:

```text
https://chalkmark.onrender.com/mcp
```

### Option A: Claude.ai (Web)
1. Go to **Claude.ai → Settings → Connectors → Add custom connector**.
2. Name it **Chalkmark**.
3. Paste `https://chalkmark.onrender.com/mcp` as the connector URL and click **Add**.
4. Enable **Chalkmark** in your chat.

### Option B: Claude Desktop
Add this to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "chalkmark": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://chalkmark.onrender.com/mcp"]
    }
  }
}
```

### Sample prompt to paste into Claude
> Turn this policy into a live training playbook in Chalkmark with 3 clear steps and a 3-question certification quiz (passing score 80%):
>
> *"Remote Expense Policy: Employees may expense up to $50/month for home internet and $100/quarter for office supplies. Receipts must be uploaded in Expensify within 14 days of purchase. Equipment over $250 requires manager approval before buying."*

Claude will call `create_playbook` and reply with both the **live learner URL** and the **manager editor URL**.

---

## MCP Tools Exposed

| Tool | What it does |
| :--- | :--- |
| `create_playbook` | Creates a new SOP playbook with ordered steps and multiple-choice quiz questions |
| `list_playbooks` | Lists playbooks in the workspace with attempt counts, pass rates, and URLs |
| `get_playbook` | Fetches full SOP steps, quiz questions, and recent learner completions |
| `update_playbook` | Updates title, description, passing score, status, steps, or quiz questions |
| `get_completion_stats` | Returns learner scores, pass rate, average score, and issued certificate IDs |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, React Router, Lucide Icons
- **Backend:** Node.js 22+, Express 5, Zod
- **Database:** Built-in `node:sqlite` (`DatabaseSync`) — zero external DB setup required
- **MCP:** `@modelcontextprotocol/sdk` (`StreamableHTTPServerTransport` at `/mcp`)
- **AI inside the app:** None (`aiInside: false`)

---

## Project Structure

```text
├── server/
│   ├── index.ts            # Express server, static client serving, /api & /mcp mount
│   ├── db.ts               # SQLite schema + idempotent demo seeding
│   ├── auth.ts             # Scrypt password hashing + HMAC session tokens
│   ├── playbookService.ts  # Shared CRUD, quiz grading, certificate lookup
│   ├── routes.ts           # REST API for dashboard, editor, public portal, certificates
│   └── mcp.ts              # Remote Streamable HTTP MCP server (/mcp)
├── src/
│   ├── pages/
│   │   ├── LandingPage.tsx         # Hero + Sign in / Register / 1-click demo
│   │   ├── DashboardPage.tsx       # Workspace KPIs + playbooks list
│   │   ├── PlaybookEditorPage.tsx  # SOP & quiz editor + completions analytics
│   │   ├── PublicLearnerPage.tsx   # Distraction-free learner SOP + quiz flow
│   │   └── CertificatePage.tsx     # Printable completion certificate
│   ├── components/
│   │   └── McpConnectModal.tsx     # Copy-paste Claude.ai & Claude Desktop setup
│   └── lib/api.ts                  # Typed API client
├── render.yaml             # Render deployment blueprint
└── package.json
```

---

## Run Locally

Requires **Node.js 22+** (for `node:sqlite`).

```bash
npm install
npm run dev
```

- Web app: `http://localhost:5173`
- API & MCP server: `http://localhost:3001` (`http://localhost:3001/mcp`)

### Production Build

```bash
npm run build
npm start
```

---

Built by **Prateek Pulkit** for the Volopay Product & Tech Assignment.
