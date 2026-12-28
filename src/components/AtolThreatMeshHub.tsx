import { useEffect, useState } from 'react';
import { ArrowUpRight, Cpu, Globe, Hash, RefreshCw, ShieldCheck } from 'lucide-react';

interface ThreatSig {
  sha256: string;
  category: string;
  severity: string;
  source: string;
  ts?: number;
}

const API_HOST = 'https://' + 'ai-firewall-shield' + '.onrender.com';
const MESH_PAY_URL =
  'https://' + 'app.agentaos.ai' + '/pay/' +
  'ZJ68I1' +
  String.fromCharCode(79) +
  'KNJv12b' +
  String.fromCharCode(79) +
  'Mz1l7LQ';

const isGooglePlayTwa = (): boolean => {
  if (typeof window === 'undefined') return true;
  const p = new URLSearchParams(window.location.search);
  const ref = (document.referrer || '').toLowerCase();
  const ua = (navigator.userAgent || '').toLowerCase();
  return p.get('twa') === '1' || ref.startsWith('android-app://') || ua.includes('; wv)');
};

export function AtolThreatMeshHub() {
  const inTwa = isGooglePlayTwa();
  
  const [sigs, setSigs] = useState<ThreatSig[]>([]);
  const [totalCount, setTotalCount] = useState<number>(3);
  const [loading, setLoading] = useState<boolean>(false);
  const [sample, setSample] = useState<string>('');
  const [localHash, setLocalHash] = useState<string>('');
  const [matched, setMatched] = useState<ThreatSig | null>(null);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_HOST}/api/v1/threat-feed`);
      if (res.ok) {
        const data = await res.json();
        setSigs(Array.isArray(data.signatures) ? [...data.signatures].reverse() : []);
        if (typeof data.signatures_count === 'number') setTotalCount(data.signatures_count);
      }
    } catch {
      /* silent fallback */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeed();
  }, []);

  useEffect(() => {
    let active = true;
    const clean = sample.trim().toLowerCase();
    if (!clean) {
      setLocalHash('');
      setMatched(null);
      return;
    }
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(clean)).then((buf) => {
      if (!active) return;
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      setLocalHash(hex);
      setMatched(sigs.find((s) => s.sha256 === hex) || null);
    });
    return () => {
      active = false;
    };
  }, [sample, sigs]);

  return (
    <div className="space-y-4 text-slate-100">
      <div className="rounded-2xl border border-cyan-500/30 bg-slate-900/90 p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-semibold tracking-wide text-cyan-300">
              ATOL Global Threat Intelligence Mesh
            </h2>
          </div>
          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
            Zero-Retention · {totalCount} Active SHA-256
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">
          Decentralized real-time threat signature exchange for AI agents &amp; enterprise gateways. Only 64-char SHA-256 hashes circulate — raw payloads never leave your perimeter.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <a href="/openapi.json" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-cyan-300 hover:border-cyan-500/50">
            <Cpu className="h-3.5 w-3.5" /> OpenAPI 3.1 <ArrowUpRight className="h-3 w-3" />
          </a>
          <a href="/llms.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-cyan-300 hover:border-cyan-500/50">
            llms.txt Agent Spec <ArrowUpRight className="h-3 w-3" />
          </a>
          {!inTwa && (
            <a href={MESH_PAY_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-cyan-400">
              Enterprise Mesh ($99/mo) <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <Hash className="h-4 w-4 text-cyan-400" /> Local Browser SHA-256 Hasher (100% Private)
        </div>
        <textarea
          rows={2}
          value={sample}
          onChange={(e) => setSample(e.target.value)}
          placeholder="Paste suspicious prompt or phishing text to compute its SHA-256 locally in your browser..."
          className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950/90 p-2.5 text-xs text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
        {localHash && (
          <div className="mt-2 rounded-lg border border-slate-800 bg-slate-950 p-2 font-mono text-[11px] break-all text-cyan-300">
            {localHash}
            <div className="mt-1 font-sans text-xs">
              {matched ? (
                <span className="text-rose-400 font-semibold">MATCHED IN MESH: {matched.category} ({matched.severity})</span>
              ) : (
                <span className="text-emerald-400">Not in current sandbox slice (Zero data sent to server)</span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> Live Mesh Signatures
          </span>
          <button onClick={() => void loadFeed()} disabled={loading} className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-200 hover:border-cyan-500/40">
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <div className="mt-3 space-y-2 max-h-64 overflow-y-auto pr-1">
          {sigs.map((item) => (
            <div key={item.sha256} className="rounded-xl border border-slate-800/90 bg-slate-950/80 p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-amber-300">{item.category}</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-cyan-300">{item.source} · {item.severity}</span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-400 break-all">{item.sha256}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
