import { useState } from 'react';
import { X, Copy, Check, Plug, Sparkles } from 'lucide-react';

interface McpConnectModalProps {
  open: boolean;
  onClose: () => void;
  userEmail?: string;
}

export function McpConnectModal({ open, onClose, userEmail }: McpConnectModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const origin = window.location.origin;
  const mcpUrl = userEmail
    ? `${origin}/mcp?email=${encodeURIComponent(userEmail)}`
    : `${origin}/mcp`;

  const desktopConfig = JSON.stringify(
    {
      mcpServers: {
        chalkmark: {
          command: 'npx',
          args: ['-y', 'mcp-remote', mcpUrl],
        },
      },
    },
    null,
    2
  );

  const samplePrompt = `Turn this policy into a live training playbook in Chalkmark with 3 clear steps and a 3-question certification quiz (passing score 80%):

"Remote Expense Policy: Employees may expense up to $50/month for home internet and $100/quarter for office supplies. Receipts must be uploaded in Expensify within 14 days of purchase. Equipment over $250 requires manager approval before buying."`;

  function copy(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900 p-4">
      <div className="card-3d max-h-[90vh] w-full max-w-2xl overflow-y-auto border-2 border-stone-900 bg-white p-7">
        <div className="flex items-start justify-between gap-4 rounded-2xl bg-[#BBF7D0] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#16A34A] text-white">
              <Plug className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900">Connect to Claude via MCP</h2>
              <p className="text-sm text-stone-700">
                Zero AI inside Chalkmark — your Claude plan does all the thinking and pushes live playbooks here.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-white p-2 text-stone-700 transition hover:bg-[#FEF08A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-stone-600">
              1. Your Live Remote MCP Endpoint
            </label>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-xl border-2 border-stone-300 bg-[#DBEAFE] px-3.5 py-2.5 text-sm font-medium text-stone-900">
                {mcpUrl}
              </code>
              <button
                onClick={() => copy('url', mcpUrl)}
                className="btn-3d-orange inline-flex items-center gap-1.5 bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]"
              >
                {copiedKey === 'url' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedKey === 'url' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#93C5FD] bg-[#DBEAFE] p-4">
            <h3 className="text-sm font-bold text-stone-900">Option A: Claude.ai (Web / Custom Connector)</h3>
            <ol className="mt-2 list-inside list-decimal space-y-1.5 text-sm text-stone-800">
              <li>Open <strong>Claude.ai → Settings → Connectors → Add custom connector</strong>.</li>
              <li>Name it <strong>Chalkmark</strong> and paste the MCP Endpoint URL above.</li>
              <li>Click <strong>Add</strong> and enable the connector in your chat.</li>
            </ol>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-800">Option B: Claude Desktop (`claude_desktop_config.json`)</h3>
              <button
                onClick={() => copy('cfg', desktopConfig)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:text-[#C2410C]"
              >
                {copiedKey === 'cfg' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'cfg' ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-2xl bg-stone-900 p-4 text-xs text-white">
              {desktopConfig}
            </pre>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-800">
                <Sparkles className="h-4 w-4 text-[#EA580C]" />
                Try this prompt in Claude
              </h3>
              <button
                onClick={() => copy('prompt', samplePrompt)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#EA580C] hover:text-[#C2410C]"
              >
                {copiedKey === 'prompt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === 'prompt' ? 'Copied' : 'Copy prompt'}
              </button>
            </div>
            <pre className="mt-2 whitespace-pre-wrap rounded-2xl border-2 border-[#FDBA74] bg-[#FFEDD5] p-4 text-xs leading-relaxed text-stone-900">
              {samplePrompt}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
