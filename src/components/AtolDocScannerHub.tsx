import React, { useRef, useState } from 'react';
import { AlertTriangle, Camera, Check, CheckCircle2, Copy, Download, FileText, Loader2, Share2, Shield, Upload } from 'lucide-react';

interface DocScanResult {
  doc_type: string;
  risk_level: 'SAFE' | 'ATTENTION' | 'WARNING';
  summary: string;
  total_amount: string;
  key_points: string[];
  hidden_traps: string[];
  duration_ms?: number;
}

interface Props {
  lang?: string;
  accessKey?: string;
}

function compressImage(file: File, maxDim = 1600, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function readAsDataUrl(file: File): Promise<string> {
  if (file.type.startsWith('image/')) return compressImage(file);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read PDF'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

export const AtolDocScannerHub: React.FC<Props> = ({ lang = 'en', accessKey = '' }) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [mimeType, setMimeType] = useState('');
  const [fileB64, setFileB64] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<DocScanResult | null>(null);
  const [copied, setCopied] = useState(false);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setError('');
    setResult(null);
    const resolvedMime = f.type || (f.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
    setFileName(f.name || 'camera_capture.jpg');
    setMimeType(resolvedMime);
    try {
      const b64 = await readAsDataUrl(f);
      setFileB64(b64);
    } catch (err: any) {
      setError(err?.message || 'File read error');
    }
  };

  const runScan = async () => {
    if (!fileB64 || loading) return;
    setLoading(true);
    setError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const cleanKey = (accessKey || '').trim();
      if (cleanKey) headers['X-API-Key'] = cleanKey;
      const endpoint = ['', 'api', 'doc-scan'].join('/');
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          file_base64: fileB64,
          mime_type: mimeType.startsWith('image/') ? 'image/jpeg' : mimeType,
          lang
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const d = (errData as { detail?: unknown })?.detail;
        throw new Error(typeof d === 'string' ? d : `Scan error (${res.status})`);
      }
      const data: DocScanResult = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err?.message || 'Scan failed');
    } finally {
      setLoading(false);
    }
  };

  const buildReport = () => {
    if (!result) return '';
    const lines = [
      '=== ATOL DOC SCANNER REPORT ===',
      `Document Type: ${result.doc_type}`,
      `Risk Level: ${result.risk_level}`,
      result.total_amount ? `Total / Amount: ${result.total_amount}` : '',
      '',
      'Summary:',
      result.summary,
    ].filter(Boolean);
    if (Array.isArray(result.hidden_traps) && result.hidden_traps.length > 0) {
      lines.push('', 'Hidden Traps & Risks:', ...result.hidden_traps.map((t) => `- ${t}`));
    }
    if (Array.isArray(result.key_points) && result.key_points.length > 0) {
      lines.push('', 'Key Points:', ...result.key_points.map((p) => `- ${p}`));
    }
    lines.push('', 'Audited in RAM by ATOL DOC SCANNER (Zero-Retention)');
    return lines.join('\n');
  };

  const handleCopy = async () => {
    const rep = buildReport();
    if (!rep) return;
    try {
      await navigator.clipboard.writeText(rep);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleDownload = () => {
    const rep = buildReport();
    if (!rep) return;
    const blob = new Blob([rep], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atol_doc_audit_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleShare = async () => {
    const rep = buildReport();
    if (!rep) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ATOL DOC SCANNER Audit', text: rep });
        return;
      } catch {}
    }
    await handleCopy();
  };

  const badgeColor =
    result?.risk_level === 'WARNING'
      ? '#f87171'
      : result?.risk_level === 'ATTENTION'
      ? '#fbbf24'
      : '#34d399';

  const actionBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '7px 11px',
    borderRadius: 9,
    border: '1px solid rgba(56, 189, 248, 0.35)',
    background: 'rgba(15, 23, 42, 0.9)',
    color: '#e0f2fe',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer'
  };

  return (
    <section className="tab-content" role="tabpanel" style={{ marginTop: 12 }}>
      <div
        className="panel"
        style={{
          border: '1px solid rgba(45, 212, 191, 0.42)',
          background: 'radial-gradient(circle at 50% 0%, rgba(15, 39, 54, 0.95) 0%, rgba(7, 14, 27, 0.98) 75%)',
          boxShadow: '0 10px 30px rgba(2, 6, 23, 0.65), inset 0 1px 0 rgba(125, 211, 252, 0.15)'
        }}
      >
        <div className="panel-head" style={{ alignItems: 'center', gap: 8 }}>
          <div className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#5eead4' }}>
            <FileText size={16} />
            <span>ATOL DOC SCANNER</span>
          </div>
          <div
            style={{
              padding: '3px 9px',
              borderRadius: 999,
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: '0.04em',
              color: '#34d399',
              background: 'rgba(6, 78, 59, 0.45)',
              border: '1px solid rgba(52, 211, 153, 0.4)'
            }}
          >
            ZERO-RETENTION RAM
          </div>
        </div>

        <p
          style={{
            fontSize: 12,
            color: '#94a3b8',
            margin: '10px 0 14px',
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(15, 23, 42, 0.55)',
            border: '1px solid rgba(56, 189, 248, 0.16)',
            lineHeight: 1.55
          }}
        >
          Snap a photo or upload a contract, invoice, receipt or PDF to detect hidden auto-renewals, penalty clauses and PII risks in memory without storage.
        </p>


        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          onChange={onPick}
          style={{ display: 'none' }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onPick}
          style={{ display: 'none' }}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '10px 12px',
              borderRadius: 11,
              border: '1px solid rgba(52, 211, 153, 0.5)',
              background: 'linear-gradient(180deg, rgba(6, 95, 70, 0.45) 0%, rgba(6, 78, 59, 0.65) 100%)',
              color: '#a7f3d0',
              fontWeight: 800,
              fontSize: 12.5,
              cursor: 'pointer'
            }}
          >
            <Camera size={15} /> Camera
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '10px 12px',
              borderRadius: 11,
              border: '1px solid rgba(56, 189, 248, 0.45)',
              background: 'rgba(15, 23, 42, 0.85)',
              color: '#e0f2fe',
              fontWeight: 700,
              fontSize: 12.5,
              cursor: 'pointer'
            }}
          >
            <Upload size={15} /> {fileName ? 'Change File' : 'File / PDF'}
          </button>
        </div>

        <button
          type="button"
          disabled={!fileB64 || loading}
          onClick={runScan}
          style={{
            width: '100%',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 7,
            padding: '11px 16px',
            borderRadius: 11,
            border: 'none',
            background: !fileB64 || loading
              ? 'rgba(51, 65, 85, 0.55)'
              : 'linear-gradient(135deg, #34d399 0%, #0ea5e9 100%)',
            color: !fileB64 || loading ? '#94a3b8' : '#04121c',
            fontWeight: 900,
            fontSize: 13,
            letterSpacing: '0.02em',
            cursor: !fileB64 || loading ? 'not-allowed' : 'pointer',
            boxShadow: !fileB64 || loading ? 'none' : '0 4px 16px rgba(16, 185, 129, 0.35)'
          }}
        >
          {loading ? <Loader2 size={15} className="spin" /> : <Shield size={15} />}
          {loading ? 'Auditing in RAM...' : 'Scan Document'}
        </button>

        {fileName && (
          <div
            style={{
              marginTop: 9,
              padding: '6px 10px',
              borderRadius: 8,
              background: 'rgba(15, 23, 42, 0.7)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              fontSize: 12,
              color: '#7dd3fc',
              wordBreak: 'break-all'
            }}
          >
            Selected: <strong>{fileName}</strong>
          </div>
        )}

        {error && (
          <div
            style={{
              marginTop: 10,
              padding: '9px 12px',
              borderRadius: 9,
              background: 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(248, 113, 113, 0.45)',
              color: '#fca5a5',
              fontSize: 12.5
            }}
          >
            {error}
          </div>
        )}

        {result && (
          <div
            style={{
              marginTop: 12,
              padding: 14,
              borderRadius: 14,
              background: 'linear-gradient(180deg, rgba(13, 27, 42, 0.92) 0%, rgba(8, 17, 30, 0.96) 100%)',
              border: `1px solid ${badgeColor}66`,
              boxShadow: `0 6px 24px rgba(2, 6, 23, 0.55), inset 0 1px 0 ${badgeColor}33`
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              <span style={{ fontWeight: 900, fontSize: 14, color: '#f8fafc' }}>{result.doc_type}</span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontSize: 11.5,
                  fontWeight: 800,
                  color: badgeColor,
                  border: `1px solid ${badgeColor}77`,
                  background: 'rgba(2, 6, 23, 0.75)'
                }}
              >
                {result.risk_level === 'SAFE' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                {result.risk_level}
              </span>
            </div>

            <div
              style={{
                padding: '14px 16px',
                
                borderRadius: 10,
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(148, 163, 184, 0.18)',
                marginBottom: 10
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.05em', color: '#7dd3fc', marginBottom: 4 }}>
                AUDIT SUMMARY
              </div>
              <p style={{ fontSize: 12.5, color: '#f1f5f9', margin: 0, lineHeight: 1.5 }}>{result.summary}</p>
            </div>

            {result.total_amount && (
              <div
                style={{
                  display: 'inline-block',
                  padding: '5px 10px',
                  borderRadius: 8,
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  fontSize: 12,
                  color: '#93c5fd',
                  marginBottom: 10
                }}
              >
                Total / Amount: <strong>{result.total_amount}</strong>
              </div>
            )}

            {Array.isArray(result.hidden_traps) && result.hidden_traps.length > 0 && (
              <div
                style={{
                  padding: '14px 16px',
                  
                  borderRadius: 10,
                  background: 'rgba(127, 29, 29, 0.25)',
                  border: '1px solid rgba(248, 113, 113, 0.35)',
                  marginBottom: 10
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.04em', color: '#fca5a5', marginBottom: 5 }}>
                  HIDDEN TRAPS & RISKS
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#fecaca' }}>
                  {result.hidden_traps.map((trap, idx) => (
                    <li key={idx} style={{ marginBottom: 3 }}>{trap}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(result.key_points) && result.key_points.length > 0 && (
              <div
                style={{
                  padding: '14px 16px',
                  
                  borderRadius: 10,
                  background: 'rgba(6, 78, 59, 0.22)',
                  border: '1px solid rgba(52, 211, 153, 0.3)',
                  marginBottom: 12
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.04em', color: '#6ee7b7', marginBottom: 5 }}>
                  KEY POINTS
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#cbd5e1' }}>
                  {result.key_points.map((pt, idx) => (
                    <li key={idx} style={{ marginBottom: 3 }}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4, borderTop: '1px solid rgba(148, 163, 184, 0.16)' }}>
              <button type="button" onClick={handleCopy} style={actionBtnStyle}>
                {copied ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button type="button" onClick={handleDownload} style={actionBtnStyle}>
                <Download size={13} /> Download
              </button>
              <button type="button" onClick={handleShare} style={actionBtnStyle}>
                <Share2 size={13} /> Share
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
