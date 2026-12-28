import React,{ useState } from 'react';
import { Check, Copy, Download, Play, Share2, ShieldAlert, Sparkles, Upload, Wrench } from 'lucide-react';


interface FixReport {
  language: string;
  confidence: number;
  root_cause: string;
  alternatives_compared: string;
  fixed_code: string;
  diff_summary: string;
  verification_tip: string;
  syntax_verified: boolean;
  syntax_note: string;
  self_healed: boolean;
  secrets_scrubbed: number;
  no_op: boolean;
  duration_ms: number;
  tier: string;
  free_remaining: number;
  free_limit: number;
}

const API_HOST = 'https://' + 'ai-firewall-shield' + '.onrender.com';

export function AtolCodeFixerHub({ accessKey = '' }: { accessKey?: string }) {
  const [code, setCode] = useState('');
  const [errorText, setErrorText] = useState('');
  const [lang, setLang] = useState('auto');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [report, setReport] = useState<FixReport | null>(null);
  const [copied, setCopied] = useState(false);

  const handleRepair = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setErr('');
    setCopied(false);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (accessKey.trim()) headers['X-API-Key'] = accessKey.trim();
      const hw = localStorage.getItem('atol_human_token') || '';
      if (hw) headers['X-ATOL-Human-Token'] = hw;

      const res = await fetch(`${API_HOST}/api/code-fixer/repair`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ code, error_text: errorText, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.detail || `Error ${res.status}`);
      } else {
        setReport(data);
      }
    } catch {
      setErr('Network error while connecting to ATOL Code Fixer engine.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!report?.fixed_code) return;
    const text = report.fixed_code;
    const fallbackCopy = () => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
    };
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        fallbackCopy();
      }
    } catch {
      fallbackCopy();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };


  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const raw = reader.result;
        if (raw.length > 30000) {
          setCode(raw.slice(0, 30000));
          setErr('File trimmed to first 30,000 chars (max API limit). Paste a specific snippet for full precision.');
        } else {
          setErr('');
          setCode(raw);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };


  const handleDownload = () => {
    if (!report?.fixed_code) return;
    const extMap: Record<string, string> = { python: 'py', typescript: 'ts', javascript: 'js', json: 'json', sql: 'sql' };
    const ext = extMap[(report.language || '').toLowerCase()] || 'txt';
    const blob = new Blob([report.fixed_code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atol-repaired.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    if (!report?.fixed_code) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ATOL Code Fixer Output', text: report.fixed_code });
        return;
      } catch { /* fallback to copy */ }
    }
    await handleCopy();
  };


  return (
    <div className="space-y-4 text-slate-100">
      <div className="rounded-2xl border border-amber-500/35 bg-slate-900/90 p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-semibold tracking-wide text-amber-300">
              ATOL Code Fixer · Principal Repair Lab
            </h2>
          </div>
          <span className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium text-cyan-300">
            {report
              ? report.tier === 'PRO'
                ? 'PRO UNLIMITED'
                : `Free Left Today: ${Math.max(0, report.free_remaining)}/${report.free_limit}`
              
              : 'Free Sandbox: 5 repairs / 24h'}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
          >
            <option value="auto">Auto-Detect Language</option>
            <option value="python">Python</option>
            <option value="typescript">TypeScript / React</option>
            <option value="javascript">JavaScript</option>
            <option value="json">JSON / Config</option>
            <option value="sql">SQL</option>
          </select>
          <input
            type="text"
            value={errorText}
            onChange={(e) => setErrorText(e.target.value)}
            placeholder="Paste error message or symptom (optional)..."
            className="sm:col-span-2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <textarea
          rows={7}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste broken code snippet here (API keys & secrets are scrubbed automatically)..."
          className="mt-2.5 w-full rounded-xl border border-slate-700 bg-slate-950/95 p-3 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-amber-400/60">
            <Upload className="h-3.5 w-3.5 text-amber-400" />
            Upload File
            <input
              type="file"
              accept=".py,.ts,.tsx,.js,.jsx,.json,.sql,.html,.css,.txt,.md,.yaml,.yml,.sh"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => void handleRepair()}
            disabled={loading || !code.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {loading ? 'Analyzing & Synthesizing...' : 'Run Smart Repair'}
          </button>
        </div>


        {err && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{err}</span>
          </div>
        )}
      </div>

      {report && (
        <div className="space-y-3 rounded-2xl border border-emerald-500/35 bg-slate-900/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300">
                {report.language.toUpperCase()} · {report.confidence}% Confidence
              </span>
              {report.self_healed && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-300">
                  <Sparkles className="h-3 w-3" /> Alternative Synthesized
                </span>
              )}
              {report.secrets_scrubbed > 0 && (
                <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-cyan-300">
                  {report.secrets_scrubbed} secret(s) scrubbed
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400">{report.duration_ms} ms</span>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-xs space-y-1.5">
            <div><strong className="text-amber-300">Root Cause:</strong> {report.root_cause}</div>
            {report.alternatives_compared && (
              <div><strong className="text-cyan-300">Why Best Option:</strong> {report.alternatives_compared}</div>
            )}
            <div className="text-[11px] text-emerald-400">✓ {report.syntax_note}</div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Repaired Production Code
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-100 hover:border-emerald-400"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Code'}
              </button>
            </div>
            <pre className="max-h-80 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-emerald-200">
              {report.fixed_code}
            </pre>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-500/25"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
