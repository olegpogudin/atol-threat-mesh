import React, { useRef, useState } from 'react';
import { AlertTriangle, Camera, Check, CheckCircle2, Copy, Download, FileCheck2, FileText, Loader2, Lock, Share2, Shield, Sparkles, Upload } from 'lucide-react';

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
  const [fileSizeLabel, setFileSizeLabel] = useState('');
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
    if (f.size > 5 * 1024 * 1024) {
      setError('File too large (max 5 MB).');
      return;
    }
    setError('');
    setResult(null);
    const resolvedMime = f.type || (f.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
    setFileName(f.name || 'camera_capture.jpg');
    setFileSizeLabel(f.size >= 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(2)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`);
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
      '=== ATOL DOC SCANNER FORENSIC REPORT ===',
      `Document Type: ${result.doc_type}`,
      `Risk Level: ${result.risk_level}`,
      result.total_amount ? `Total / Exposure: ${result.total_amount}` : '',
      '',
      'Executive Summary:',
      result.summary,
    ].filter(Boolean);
    if (Array.isArray(result.hidden_traps) && result.hidden_traps.length > 0) {
      lines.push('', 'Hidden Traps & Legal Risks:', ...result.hidden_traps.map((t) => `- ${t}`));
    }
    if (Array.isArray(result.key_points) && result.key_points.length > 0) {
      lines.push('', 'Key Audit Findings:', ...result.key_points.map((p) => `- ${p}`));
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
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleShare = async () => {
    const rep = buildReport();
    if (!rep) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ATOL DOC SCANNER Forensic Audit', text: rep });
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
    gap: 6,
    padding: '8px 13px',
    borderRadius: 10,
    border: '1px solid rgba(251, 191, 36, 0.32)',
    background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.95) 0%, rgba(7, 13, 25, 0.98) 100%)',
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(2, 6, 23, 0.45)'
  };

  const scopePillStyle: React.CSSProperties = {
    padding: '4px 9px',
    borderRadius: 7,
    fontSize: 10.5,
    fontWeight: 700,
    letterSpacing: '0.03em',
    color: '#cbd5e1',
    background: 'rgba(15, 23, 42, 0.78)',
    border: '1px solid rgba(148, 163, 184, 0.22)'
  };

  return (
    <section className="tab-content" role="tabpanel" style={{ marginTop: 12 }}>
      <div
        className="panel"
        style={{
          border: '1px solid rgba(245, 158, 11, 0.42)',
          background:
            'radial-gradient(circle at 12% 0%, rgba(245, 158, 11, 0.14) 0%, transparent 45%), radial-gradient(circle at 88% 0%, rgba(16, 185, 129, 0.16) 0%, transparent 50%), linear-gradient(180deg, rgba(11, 22, 38, 0.98) 0%, rgba(5, 11, 22, 0.99) 100%)',
          boxShadow: '0 14px 36px rgba(2, 6, 23, 0.78), inset 0 1px 0 rgba(253, 224, 71, 0.22)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            paddingBottom: 12,
            borderBottom: '1px solid rgba(245, 158, 11, 0.2)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 11,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.24) 0%, rgba(16, 185, 129, 0.24) 100%)',
                border: '1px solid rgba(251, 191, 36, 0.5)',
                boxShadow: '0 4px 14px rgba(245, 158, 11, 0.2)'
              }}
            >
              <FileText size={19} color="#fcd34d" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 15, fontWeight: 900, letterSpacing: '0.04em', color: '#fef3c7' }}>
                  ATOL DOC SCANNER
                </span>
                <Sparkles size={13} color="#fbbf24" />
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', color: '#94a3b8', marginTop: 1 }}>
                AI FORENSIC &amp; CONTRACT AUDIT ENGINE
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '4px 9px',
                borderRadius: 999,
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: '0.05em',
                color: '#6ee7b7',
                background: 'rgba(6, 78, 59, 0.55)',
                border: '1px solid rgba(52, 211, 153, 0.45)'
              }}
            >
              <Lock size={10} /> ZERO-RETENTION RAM
            </span>
          </div>
        </div>

        <div
          style={{
            margin: '12px 0',
            padding: '12px 14px',
            borderRadius: 12,
            background: 'rgba(9, 17, 31, 0.78)',
            border: '1px solid rgba(245, 158, 11, 0.22)'
          }}
        >
          <p style={{ fontSize: 12, color: '#cbd5e1', margin: '0 0 10px', lineHeight: 1.55 }}>
            Capture or upload contracts, invoices, receipts or PDFs (up to 5 MB) for instant forensic clause inspection, hidden auto-renewal detection and PII exposure audit — processed strictly in RAM with zero storage.
          </p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span style={scopePillStyle}>Contracts &amp; NDA</span>
            <span style={scopePillStyle}>Invoices &amp; Tax</span>
            <span style={scopePillStyle}>Hidden Clauses</span>
            <span style={scopePillStyle}>PII Leak Shield</span>
          </div>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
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

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              padding: '12px 14px',
              borderRadius: 12,
              border: '1px solid rgba(52, 211, 153, 0.55)',
              background: 'linear-gradient(180deg, rgba(6, 95, 70, 0.55) 0%, rgba(4, 65, 49, 0.85) 100%)',
              color: '#d1fae5',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(6, 78, 59, 0.35), inset 0 1px 0 rgba(167, 243, 208, 0.2)'
            }}
          >
            <Camera size={16} /> Live Camera
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              padding: '12px 14px',
              borderRadius: 12,
              border: '1px solid rgba(251, 191, 36, 0.45)',
              background: 'linear-gradient(180deg, rgba(30, 41, 59, 0.85) 0%, rgba(15, 23, 42, 0.95) 100%)',
              color: '#fef3c7',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(2, 6, 23, 0.45), inset 0 1px 0 rgba(253, 224, 71, 0.16)'
            }}
          >
            <Upload size={16} /> {fileName ? 'Replace File' : 'Upload File / PDF'}
          </button>
        </div>

        {fileName && (
          <div
            style={{
              marginBottom: 10,
              padding: '9px 12px',
              borderRadius: 10,
              background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.14) 0%, rgba(15, 23, 42, 0.85) 100%)',
              border: '1px solid rgba(52, 211, 153, 0.38)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              fontSize: 12,
              color: '#a7f3d0'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, wordBreak: 'break-all' }}>
              <FileCheck2 size={14} color="#34d399" />
              <strong>{fileName}</strong>
            </span>
            {fileSizeLabel && (
              <span
                style={{
                  flexShrink: 0,
                  padding: '2px 7px',
                  borderRadius: 6,
                  fontSize: 10.5,
                  fontWeight: 800,
                  background: 'rgba(6, 78, 59, 0.6)',
                  color: '#6ee7b7'
                }}
              >
                {fileSizeLabel}
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={!fileB64 || loading}
          onClick={runScan}
          style={{
            width: '100%',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '13px 18px',
            borderRadius: 12,
            border: !fileB64 || loading ? '1px solid rgba(71, 85, 105, 0.45)' : '1px solid rgba(253, 224, 71, 0.55)',
            background:
              !fileB64 || loading
                ? 'rgba(30, 41, 59, 0.6)'
                : 'linear-gradient(135deg, #f59e0b 0%, #10b981 55%, #0ea5e9 100%)',
            color: !fileB64 || loading ? '#94a3b8' : '#030b14',
            fontWeight: 900,
            fontSize: 13.5,
            letterSpacing: '0.04em',
            cursor: !fileB64 || loading ? 'not-allowed' : 'pointer',
            boxShadow: !fileB64 || loading ? 'none' : '0 6px 22px rgba(245, 158, 11, 0.32)'
          }}
        >
          {loading ? <Loader2 size={16} className="spin" /> : <Shield size={16} />}
          {loading ? 'AUDITING DOCUMENT IN RAM...' : 'RUN FORENSIC SCAN'}
        </button>

        {error && (
          <div
            style={{
              marginTop: 10,
              padding: '10px 13px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.16)',
              border: '1px solid rgba(248, 113, 113, 0.5)',
              color: '#fecaca',
              fontSize: 12.5,
              fontWeight: 600
            }}
          >
            {error}
          </div>
        )}

        {result && (
          <div
            style={{
              marginTop: 14,
              padding: 16,
              borderRadius: 14,
              background: 'linear-gradient(180deg, rgba(13, 25, 42, 0.96) 0%, rgba(6, 13, 24, 0.99) 100%)',
              border: `1px solid ${badgeColor}77`,
              boxShadow: `0 10px 28px rgba(2, 6, 23, 0.7), inset 0 1px 0 ${badgeColor}44`
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.06em', color: '#94a3b8' }}>
                  CLASSIFIED DOCUMENT
                </div>
                <span style={{ fontWeight: 900, fontSize: 15, color: '#f8fafc' }}>{result.doc_type}</span>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  color: badgeColor,
                  border: `1px solid ${badgeColor}88`,
                  background: 'rgba(2, 6, 23, 0.85)',
                  boxShadow: `0 0 14px ${badgeColor}33`
                }}
              >
                {result.risk_level === 'SAFE' ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {result.risk_level}
              </span>
            </div>

            {result.total_amount && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 13px',
                  borderRadius: 10,
                  background: 'linear-gradient(90deg, rgba(245, 158, 11, 0.14) 0%, rgba(14, 165, 233, 0.12) 100%)',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  fontSize: 12.5,
                  color: '#fde68a',
                  marginBottom: 10
                }}
              >
                <span style={{ fontWeight: 700, letterSpacing: '0.03em' }}>TOTAL / FINANCIAL EXPOSURE</span>
                <strong style={{ fontSize: 14, color: '#fef3c7' }}>{result.total_amount}</strong>
              </div>
            )}

            <div
              style={{
                padding: '13px 15px',
                borderRadius: 11,
                background: 'rgba(15, 23, 42, 0.72)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                marginBottom: 10
              }}
            >
              <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '0.06em', color: '#fcd34d', marginBottom: 5 }}>
                EXECUTIVE AUDIT SUMMARY
              </div>
              <p style={{ fontSize: 12.5, color: '#f1f5f9', margin: 0, lineHeight: 1.55 }}>{result.summary}</p>
            </div>

            {Array.isArray(result.hidden_traps) && result.hidden_traps.length > 0 && (
              <div
                style={{
                  padding: '13px 15px',
                  borderRadius: 11,
                  background: 'rgba(127, 29, 29, 0.28)',
                  border: '1px solid rgba(248, 113, 113, 0.42)',
                  marginBottom: 10
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.05em', color: '#fca5a5', marginBottom: 6 }}>
                  HIDDEN TRAPS &amp; LEGAL RISKS
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#fecaca' }}>
                  {result.hidden_traps.map((trap, idx) => (
                    <li key={idx} style={{ marginBottom: 4 }}>{trap}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(result.key_points) && result.key_points.length > 0 && (
              <div
                style={{
                  padding: '13px 15px',
                  borderRadius: 11,
                  background: 'rgba(6, 78, 59, 0.26)',
                  border: '1px solid rgba(52, 211, 153, 0.36)',
                  marginBottom: 12
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.05em', color: '#6ee7b7', marginBottom: 6 }}>
                  KEY AUDIT FINDINGS
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#cbd5e1' }}>
                  {result.key_points.map((pt, idx) => (
                    <li key={idx} style={{ marginBottom: 4 }}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 10, borderTop: '1px solid rgba(148, 163, 184, 0.18)' }}>
              <button type="button" onClick={handleCopy} style={actionBtnStyle}>
                {copied ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy Report'}
              </button>
              <button type="button" onClick={handleDownload} style={actionBtnStyle}>
                <Download size={14} /> Download .TXT
              </button>
              <button type="button" onClick={handleShare} style={actionBtnStyle}>
                <Share2 size={14} /> Share Audit
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
