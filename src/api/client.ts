import {
  keepPreviousData, useMutation, useQuery,
  type QueryKey, type UseMutationOptions, type UseQueryOptions,
} from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const P = '/api/firewall-security';
// Должен быть больше серверного максимума (~12 с: вердикт ‖ генерация 8 с + output guard 4 с)
const CHAT_TIMEOUT_MS = 45_000;


export type ChatResult = {
  request_id: string; status: 'SAFE' | 'BLOCKED'; reply?: string | null;
  threat_type?: string | null; reason?: string | null; duration_ms: number; timestamp: string;
};
export type FirewallSummary = { status: 'ACTIVE' | 'DEGRADED'; blocked_total: number; model: string };
export type SecurityIncident = { id: string; timestamp: string; threat_type: string; reason: string };
export type IncidentList = { items: SecurityIncident[]; total: number };
export type ScreenVars = { data: { message: string } };

// --- ключ доступа: вводится пользователем, хранится только в sessionStorage, в бандл не попадает ---
const SK = 'afw_access_key';
let accessKey = '';
try { accessKey = sessionStorage.getItem(SK) ?? ''; } catch { /* storage недоступен */ }
const listeners = new Set<() => void>();
export const getAccessKey = () => accessKey;
export function setAccessKey(k: string): void {
  accessKey = k.replace(/[^\x21-\x7E]/g, '');

  try { accessKey ? sessionStorage.setItem(SK, accessKey) : sessionStorage.removeItem(SK); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}
export const useAccessKey = () =>
  useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, getAccessKey, () => '');

// --- ошибки ---
export class ApiError extends Error {
  status: number;
  timeout: boolean; // true = истёк таймаут клиента
  constructor(status: number, message: string, timeout = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.timeout = timeout;
  }
}
const FALLBACK: Record<number, string> = {
  401: 'Valid access key required.', 413: 'Request payload is too large.',
  429: 'Too many requests. Please wait a minute.', 503: 'Service temporarily unavailable.',
  502: 'Verification failed. Request rejected (fail-closed). Please try again.',
  504: 'Verification timed out. Request rejected (fail-closed). Please try again.',
};

async function detailOf(res: Response): Promise<string> {
  // 502/504: fail-closed от бэкенда или шлюза Render (тело может быть не JSON)
  if (res.status === 502 || res.status === 504) return FALLBACK[res.status];
  try {
    const d = ((await res.json()) as { detail?: unknown })?.detail;
    if (typeof d === 'string' && d) return d;
    if (Array.isArray(d)) {
      return d.map((x) => (x && typeof x === 'object' && 'msg' in x ? String((x as { msg: unknown }).msg) : String(x))).join('; ');
    }
  } catch { /* тело не JSON */ }
  return FALLBACK[res.status] ?? `HTTP ${res.status}`;
}

async function request<T>(path: string, init: RequestInit = {}, timeoutMs = CHAT_TIMEOUT_MS): Promise<T> {

  const headers = new Headers(init.headers);
  headers.set('Content-Type', 'application/json');
  const cleanKey = accessKey.replace(/[^\x21-\x7E]/g, '');
  if (cleanKey) headers.set('X-API-Key', cleanKey);
  

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${API}${path}`, { ...init, headers, signal: ctl.signal });
    if (!res.ok) throw new ApiError(res.status, await detailOf(res));
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e instanceof DOMException && e.name === 'AbortError') throw new ApiError(0, 'Request timed out.', true);
    throw new ApiError(0, 'Unable to connect to the server.');
  } finally {
    clearTimeout(timer);
  }
}

// Прогрев бесплатного Render (холодный старт): вызвать один раз при загрузке приложения
export const wakeServer = (): void => { void fetch(`${API}/healthz`).catch(() => { /* ignore */ }); };

type QOpts<T> = { query?: Omit<UseQueryOptions<T>, 'queryFn' | 'queryKey'> & { queryKey?: QueryKey } };
type MOpts = { mutation?: UseMutationOptions<ChatResult, Error, ScreenVars> };

function useGet<T>(key: QueryKey, path: string, admin: boolean, o?: QOpts<T>) {
  const k = useAccessKey();
  return useQuery<T>({
    retry: (n: number, e: unknown) => n < 1 && !(e instanceof ApiError && e.status >= 400 && e.status < 500),
    ...o?.query,
    queryKey: admin ? [...key, k] : key,
    enabled: (admin ? !!k : true) && (o?.query?.enabled ?? true),
    queryFn: () => request<T>(path),
  } as UseQueryOptions<T>);
}

export const getGetFirewallSummaryQueryKey = () => ['firewall', 'summary'] as const;
export const getHealthCheckQueryKey = () => ['firewall', 'health'] as const;
export const getGetSecurityIncidentsQueryKey = (p?: { limit: number; offset: number }): QueryKey =>
  p ? ['firewall', 'incidents', p.limit, p.offset] : ['firewall', 'incidents'];

export const useGetFirewallSummary = (o?: QOpts<FirewallSummary>) =>
  useGet<FirewallSummary>(getGetFirewallSummaryQueryKey(), `${P}/summary`, false, o);

export const useHealthCheck = (o?: QOpts<{ status: string }>) =>
  useGet<{ status: string }>(getHealthCheckQueryKey(), `${P}/healthz`, false, o);

export const useGetSecurityIncidents = (
  o?: QOpts<IncidentList>,
  page: { limit?: number; offset?: number } = {},
) => {
  const limit = page.limit ?? 50;
  const offset = page.offset ?? 0;
  return useGet<IncidentList>(
    getGetSecurityIncidentsQueryKey({ limit, offset }),
    `${P}/incidents?limit=${limit}&offset=${offset}`,
    true,
    { query: { placeholderData: keepPreviousData, ...o?.query } } as QOpts<IncidentList>,
  );
};

export function useScreenPrompt(o?: MOpts) {
  return useMutation<ChatResult, Error, ScreenVars>({
    // один повтор только при обрыве сети (не при таймауте): холодный старт Render
    retry: (n, e) => n < 1 && e instanceof ApiError && e.status === 0 && !e.timeout,
    retryDelay: 1500,
    ...o?.mutation,
    mutationFn: (v) =>
      request<ChatResult>(`${P}/chat`, { method: 'POST', body: JSON.stringify(v.data) }, CHAT_TIMEOUT_MS),
  });
}
export interface SupportTurn {
  role: 'user' | 'assistant';
  text: string;
}

export const askSupport = async (
  message: string,
  history: SupportTurn[] = [],
  isTwa = false,
): Promise<{ reply: string }> => {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8_500);
  try {
    const cleanKey = accessKey.replace(/[^\x21-\x7E]/g, '').slice(0, 256);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (cleanKey) headers['X-API-Key'] = cleanKey;
    const res = await fetch(`${API}${P}/support`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ message, history, is_twa: isTwa }),
      signal: ctl.signal,
    });
    if (res.ok) {
      const data = await res.json();
      const txt = data?.reply || data?.answer || data?.response || data?.message;
      if (typeof txt === 'string' && txt.trim()) return { reply: txt.trim() };
        }
    
  } catch {
    /* fallback below */
  } finally {
    clearTimeout(timer);
  }
  const q = message.toLowerCase();
  const isRu = /[а-яё]/i.test(q) && !/[іїєґ]/i.test(q);
  const isUk = /[іїєґ]/i.test(q);
  const askPlan = /(plan|price|pricing|cost|tariff|subscription|pay|buy|тариф|цен|стоимост|оплат|купи|цін|вартіст)/i.test(q);
  if (askPlan && !isTwa) {
    if (isRu) {
      return { reply: 'ATOL AI Manager: Доступны 4 тарифа — Starter Free ($0, 5 проверок/день), Lite ($9/мес, 5 000/мес), Pro API ($29/мес, 20 000/мес) и Enterprise Mesh ($99/мес, 100 000/мес, до 3 IP). Оплата через AgentaOS, возврат возможен в течение 48 часов до расхода квоты.' };
    }
    if (isUk) {
      return { reply: 'ATOL AI Manager: Доступні 4 тарифи — Starter Free ($0, 5 перевірок/день), Lite ($9/міс, 5 000/міс), Pro API ($29/міс, 20 000/міс) та Enterprise Mesh ($99/міс, 100 000/міс, до 3 IP). Оплата через AgentaOS, повернення коштів можливе протягом 48 годин.' };
    }
    return { reply: 'ATOL AI Manager: We offer 4 plans — Starter Free ($0, 5 checks/day), Lite ($9/mo, 5,000/mo), Pro API ($29/mo, 20,000/mo), and Enterprise Mesh ($99/mo, 100,000/mo, up to 3 IPs). Secure checkout via AgentaOS with a 48-hour refund window.' };
  }
  
  if (isRu) {
    return { reply: 'ATOL AI Manager на связи. ATOL SHIELD выполняет пре-скрининг промптов от инъекций за <5 мс по REST API (POST /api/firewall-security/chat) с нулевым хранением данных. Задайте любой технический или финансовый вопрос.' };
  }
  if (isUk) {
    return { reply: 'ATOL AI Manager на зв’язку. ATOL SHIELD виконує пре-скринінг промптів від ін’єкцій за <5 мс через REST API (POST /api/firewall-security/chat) без збереження персональних даних.' };
  }
  return { reply: 'ATOL AI Manager online. ATOL SHIELD provides <5ms prompt-injection pre-screening via REST API (POST /api/firewall-security/chat) with zero data retention. Ask any security or integration question.' };
};

export interface MeshPacket {
  v: string;
  node: string;
  sig: string;
  cat: string;
  sev: number;
  ts: number;
  mac: string;
}

export const sendMeshPulse = (
  pkt: MeshPacket,
): Promise<{ status: string; sig: string; node: string; detail: string }> =>
  request(`${P}/mesh/pulse`, {
    method: 'POST',
    body: JSON.stringify(pkt),
  });
