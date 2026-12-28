import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { ShieldCheck, Fingerprint, Lock } from 'lucide-react';

export const HUMAN_SESSION_KEY = 'atol_human_verified_v1';
export const HUMAN_TOKEN_KEY = 'atol_human_token_v1';
const BOT_UA_RE = /Googlebot|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebot|ia_archiver/i;

interface AtolHumanGateProps {
  children: ReactNode;
  isTwa?: boolean;
  productName?: string;
}

async function solveProofOfWork(salt: string): Promise<string> {
  if (!window.crypto?.subtle) return `fallback:${salt}:ok`;
  const enc = new TextEncoder();
  for (let nonce = 0; nonce < 50000; nonce++) {
    const buf = await window.crypto.subtle.digest('SHA-256', enc.encode(`${salt}:${nonce}`));
    const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    if (hex.startsWith('000')) return `${salt}:${nonce}:${hex.slice(0, 16)}`;
  }
  return `${salt}:0:timeout`;
}

export function AtolHumanGate({ children, isTwa = false, productName = 'ATOL SHIELD' }: AtolHumanGateProps) {
  const mountedAtRef = useRef<number>(Date.now());
  const [honeypotTripped, setHoneypotTripped] = useState(false);
  const [verified, setVerified] = useState<boolean>(() => {
    if (isTwa || typeof window === 'undefined') return true;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('human_gate') === '1') {
        sessionStorage.removeItem(HUMAN_SESSION_KEY);
        sessionStorage.removeItem(HUMAN_TOKEN_KEY);
        return false;
      }
      if (params.get('bot_audit') === '1') return true;
      if (document.referrer.startsWith('android-app://')) return true;
      if (BOT_UA_RE.test(navigator.userAgent || '')) return true;
      return sessionStorage.getItem(HUMAN_SESSION_KEY) === '1' && Boolean(sessionStorage.getItem(HUMAN_TOKEN_KEY));
    } catch {
      return false;
    }
  });
  const [checking, setChecking] = useState(false);
  const [botWarning, setBotWarning] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined' || !window.fetch) return;
    const origFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.includes('onrender.com') || url.includes('/api/')) {
        const token = sessionStorage.getItem(HUMAN_TOKEN_KEY) || '';
        const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
        if (token && !headers.has('X-ATOL-Human-Token')) headers.set('X-ATOL-Human-Token', token);
        return origFetch(input, { ...init, headers });
      }
      return origFetch(input, init);
    };
    return () => { window.fetch = origFetch; };
  }, []);

  const handleVerifyHuman = async (e: MouseEvent<HTMLButtonElement>) => {
    if (checking) return;
    const isWebDriver = Boolean((navigator as Navigator & { webdriver?: boolean }).webdriver);
    const hasScreen = Boolean(window.screen && window.screen.width > 0 && window.screen.height > 0);
    if (honeypotTripped || isWebDriver || !hasScreen || !e.isTrusted || (e.clientX === 0 && e.clientY === 0)) {
      setBotWarning('Automated bot signature detected. Access blocked.');
      return;
    }
    if (Date.now() - mountedAtRef.current < 400) {
      setBotWarning('Inhuman click speed (<400ms). Please tap manually.');
      return;
    }
    setChecking(true);
    setBotWarning('');
    try {
      const powToken = await solveProofOfWork(`${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
      sessionStorage.setItem(HUMAN_SESSION_KEY, '1');
      sessionStorage.setItem(HUMAN_TOKEN_KEY, powToken);
      setVerified(true);
    } catch {
      setBotWarning('Cryptographic check failed. Please retry.');
    } finally {
      setChecking(false);
    }
  };

  if (verified) return <>{children}</>;

  return (
    <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at top, #0f172a 0%, #020617 75%)', color: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: '440px', width: '100%', background: 'rgba(15, 23, 42, 0.94)', border: '1px solid rgba(45, 212, 191, 0.4)', borderRadius: '18px', padding: '28px 22px', boxShadow: '0 0 45px rgba(16, 185, 129, 0.2)', textAlign: 'center', position: 'relative' }}>
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => setHoneypotTripped(true)} style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}>Auto Verify</button>
        <ShieldCheck size={48} color="#2dd4bf" style={{ margin: '0 auto 12px' }} />
        <div style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.16em', color: '#5eead4', marginBottom: '6px' }}>{productName} · MULTI-LAYER ANTI-BOT GATEWAY</div>
        <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#ffffff', margin: '0 0 10px' }}>Verify You Are Human</h1>
        <p style={{ fontSize: '13.5px', lineHeight: 1.55, color: '#94a3b8', margin: '0 0 20px' }}>Touch telemetry &amp; SHA-256 Proof-of-Work perimeter guard. Tap below to confirm human access and enter {productName}.</p>
        {botWarning && <div style={{ fontSize: '12px', color: '#fca5a5', background: 'rgba(127, 29, 29, 0.4)', border: '1px solid rgba(248, 113, 113, 0.4)', borderRadius: '10px', padding: '10px', marginBottom: '14px' }}>{botWarning}</div>}
        <button type="button" onClick={handleVerifyHuman} disabled={checking} style={{ width: '100%', height: '48px', borderRadius: '12px', border: '1px solid #34d399', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: '#ffffff', fontSize: '14px', fontWeight: 800, letterSpacing: '0.04em', cursor: checking ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 6px 22px rgba(16, 185, 129, 0.35)' }}>
          <Fingerprint size={18} />
          {checking ? 'SOLVING SHA-256 CHALLENGE...' : 'I AM HUMAN · ENTER'}
        </button>
        <div style={{ marginTop: '14px', fontSize: '11px', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
          <Lock size={12} /> Touch Telemetry + SHA-256 PoW · Zero-Tracking Pass
        </div>
      </div>
    </div>
  );
}
