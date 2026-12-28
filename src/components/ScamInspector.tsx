import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Link2,
  ClipboardPaste,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Loader2,
} from 'lucide-react';

type ScamCategory = 'business' | 'links' | 'messages' | 'jobs' | 'marketplace';

interface InspectedLink {
  url: string;
  domain: string;
  signals: string[];
}

interface ScamCheckResponse {
  request_id: string;
  risk_level: 'SAFE' | 'SUSPICIOUS' | 'DANGER';
  scam_score: number;
  scam_type: string;
  red_flags: string[];
  advice: string;
  links: InspectedLink[];
  cached: boolean;
  duration_ms: number;
}

interface ScamInspectorProps {
  lang: string;
  accessKey?: string;
}

interface CopyPack {
  badge: string;
  title: string;
  subtitle: string;
  cats: Record<ScamCategory, string>;
  placeholder: string;
  pasteBtn: string;
  sampleScamBtn: string;
  sampleSafeBtn: string;
  checkBtn: string;
  checkingBtn: string;
  riskLabel: string;
  flagsTitle: string;
  adviceTitle: string;
  linksTitle: string;
  noSignals: string;
  statusSafe: string;
  statusSuspicious: string;
  statusDanger: string;
  sampleScamText: string;
  sampleSafeText: string;
  errorFallback: string;
}

const COPY: Record<string, CopyPack> = {
  en: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'Instant Anti-Scam & Phishing Link Scanner',
    subtitle: 'Check suspicious emails, invoices, links, SMS, or offers in plain human language (< 3s).',
    cats: {
      business: 'Invoices & B2B',
      links: 'Links & Domains',
      messages: 'SMS & Chats',
      jobs: 'Jobs & Offers',
      marketplace: 'Ads & Payments',
    },
    placeholder: 'Paste a suspicious link, email, invoice, SMS, or job offer here (up to 2,000 chars)...',
    pasteBtn: 'Paste',
    sampleScamBtn: 'Test Scam Link',
    sampleSafeBtn: 'Test Safe Text',
    checkBtn: 'Scan for Scam & Phishing',
    checkingBtn: 'Scanning...',
    riskLabel: 'Fraud Risk Score',
    flagsTitle: 'Key Findings & Red Flags',
    adviceTitle: 'Recommended Action',
    linksTitle: 'Detected Links & Domains',
    noSignals: 'Clean domain structure',
    statusSafe: 'SAFE • NO FRAUD DETECTED',
    statusSuspicious: 'SUSPICIOUS • PROCEED WITH CAUTION',
    statusDanger: 'DANGER • HIGH FRAUD RISK',
    sampleScamText: 'Urgent Invoice #8841: Your corporate Microsoft 365 subscription expires today. Confirm billing at http://rnicrosoft-billing-verify.top to avoid suspension.',
    sampleSafeText: 'Hello team, please find the agenda for tomorrow’s quarterly planning call at 10:00 UTC. You can review the public notes at https://github.com.',
    errorFallback: 'Inspection failed. Please check your connection or API key quota.',
  },
  uk: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'Миттєвий детектор обману та фішингових посилань',
    subtitle: 'Перевірте підозрілі листи, рахунки, посилання, СМС або вакансії простою мовою (< 3 сек).',
    cats: {
      business: 'Рахунки та B2B',
      links: 'Посилання і сайти',
      messages: 'СМС і месенджери',
      jobs: 'Вакансії та заробіток',
      marketplace: 'Оголошення та оплата',
    },
    placeholder: 'Вставте підозріле посилання, лист, рахунок, СМС або текст оголошення (до 2000 символів)...',
    pasteBtn: 'Вставити',
    sampleScamBtn: 'Тест: Шахраї',
    sampleSafeBtn: 'Тест: Безпечно',
    checkBtn: 'Перевірити на обман і фішинг',
    checkingBtn: 'Перевіряємо...',
    riskLabel: 'Рівень ризику обману',
    flagsTitle: 'Що виявлено (червоні прапорці)',
    adviceTitle: 'Що робити прямо зараз',
    linksTitle: 'Перевірені посилання та домени',
    noSignals: 'Підозрілих підмін не знайдено',
    statusSafe: 'БЕЗПЕЧНО • ОЗНАК ОБМАНУ НЕМАЄ',
    statusSuspicious: 'ПІДОЗРІЛО • ПОТРІБНА ОБЕРЕЖНІСТЬ',
    statusDanger: 'НЕБЕЗПЕЧНО • ВИСОКИЙ РИЗИК ШАХРАЙСТВА',
    sampleScamText: 'Терміново! Ваша посилка затримана на митниці. Сплатіть мито 145 грн за посиланням http://novaposhta-pay-verify.top щоб уникнути повернення.',
    sampleSafeText: 'Добрий день! Надсилаю посилання на офіційну документацію проєкту: https://github.com. Зустрічаємось о 15:00.',
    errorFallback: 'Помилка перевірки. Перевірте інтернет або ліміт API-ключа.',
  },
  ru: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'Мгновенный детектор обмана и фишинговых ссылок',
    subtitle: 'Проверьте подозрительные письма, счета, ссылки, СМС или вакансии простым языком (< 3 сек).',
    cats: {
      business: 'Счета и B2B',
      links: 'Ссылки и сайты',
      messages: 'СМС и мессенджеры',
      jobs: 'Вакансии и заработок',
      marketplace: 'Объявления и оплата',
    },
    placeholder: 'Вставьте подозрительную ссылку, письмо, счёт, СМС или текст объявления (до 2000 символов)...',
    pasteBtn: 'Вставить',
    sampleScamBtn: 'Тест: Мошенники',
    sampleSafeBtn: 'Тест: Безопасно',
    checkBtn: 'Проверить на обман и фишинг',
    checkingBtn: 'Проверяем...',
    riskLabel: 'Уровень риска обмана',
    flagsTitle: 'Что обнаружено (красные флаги)',
    adviceTitle: 'Что делать прямо сейчас',
    linksTitle: 'Проверенные ссылки и домены',
    noSignals: 'Подмены букв и уловок не найдено',
    statusSafe: 'БЕЗОПАСНО • ПРИЗНАКОВ ОБМАНА НЕТ',
    statusSuspicious: 'ПОДОЗРИТЕЛЬНО • НУЖНА ОСТОРОЖНОСТЬ',
    statusDanger: 'ОПАСНО • ВЫСОКИЙ РИСК МОШЕННИЧЕСТВА',
    sampleScamText: 'Срочный счёт #8841: оплатите продление домена компании сегодня по ссылке http://rnicrosoft-billing-verify.top иначе доступ будет закрыт.',
    sampleSafeText: 'Добрый день! Направляю ссылку на официальный репозиторий проекта: https://github.com. Созвон в 15:00.',
    errorFallback: 'Ошибка проверки. Проверьте соединение или лимит API-ключа.',
  },
  pl: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'Natychmiastowy skaner oszustw i linków phishingowych',
    subtitle: 'Sprawdź podejrzane e-maile, faktury, linki i SMS-y prostym językiem (< 3 sek.).',
    cats: {
      business: 'Faktury i B2B',
      links: 'Linki i domeny',
      messages: 'SMS i czaty',
      jobs: 'Praca i oferty',
      marketplace: 'Ogłoszenia i płatności',
    },
    placeholder: 'Wklej podejrzany link, e-mail, fakturę lub SMS (do 2000 znaków)...',
    pasteBtn: 'Wklej',
    sampleScamBtn: 'Test: Oszustwo',
    sampleSafeBtn: 'Test: Bezpieczny',
    checkBtn: 'Skanuj pod kątem oszustw',
    checkingBtn: 'Skanowanie...',
    riskLabel: 'Poziom ryzyka oszustwa',
    flagsTitle: 'Wykryte zagrożenia',
    adviceTitle: 'Zalecane działanie',
    linksTitle: 'Wykryte linki i domeny',
    noSignals: 'Czysta struktura domeny',
    statusSafe: 'BEZPIECZNE • BRAK OZNAK OSZUSTWA',
    statusSuspicious: 'PODEJRZANE • ZACHOWAJ OSTROŻNOŚĆ',
    statusDanger: 'NIEBEZPIECZNE • WYSOKIE RYZYKO OSZUSTWA',
    sampleScamText: 'Pilne: Twoja paczka InPost wymaga dopłaty 4,99 PLN. Potwierdź płatność tutaj: http://inpost-platnosc-verify.top',
    sampleSafeText: 'Cześć, przesyłam link do repozytorium projektu: https://github.com.',
    errorFallback: 'Błąd sprawdzania. Sprawdź połączenie lub limit klucza API.',
  },
  de: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'Sofort-Scanner für Betrug & Phishing-Links',
    subtitle: 'Prüfen Sie verdächtige E-Mails, Rechnungen, Links und SMS in klarer Sprache (< 3 Sek.).',
    cats: {
      business: 'Rechnungen & B2B',
      links: 'Links & Domains',
      messages: 'SMS & Chats',
      jobs: 'Jobs & Angebote',
      marketplace: 'Anzeigen & Zahlung',
    },
    placeholder: 'Verdächtigen Link, E-Mail, Rechnung oder SMS hier einfügen (bis zu 2.000 Zeichen)...',
    pasteBtn: 'Einfügen',
    sampleScamBtn: 'Test: Betrug',
    sampleSafeBtn: 'Test: Sicher',
    checkBtn: 'Auf Betrug & Phishing prüfen',
    checkingBtn: 'Wird geprüft...',
    riskLabel: 'Betrugsrisiko-Wert',
    flagsTitle: 'Erkannte Warnsignale',
    adviceTitle: 'Empfohlene Maßnahme',
    linksTitle: 'Erkannte Links & Domains',
    noSignals: 'Saubere Domain-Struktur',
    statusSafe: 'SICHER • KEIN BETRUG ERKANNT',
    statusSuspicious: 'VERDÄCHTIG • VORSICHT GEBOTEN',
    statusDanger: 'GEFAHR • HOHES BETRUGSRISIKO',
    sampleScamText: 'Dringende Rechnung: Ihr Microsoft-Konto wird heute gesperrt. Jetzt bestätigen unter http://rnicrosoft-billing-verify.top',
    sampleSafeText: 'Hallo Team, hier ist der Link zum offiziellen Projekt-Repository: https://github.com.',
    errorFallback: 'Prüfung fehlgeschlagen. Bitte Verbindung oder API-Key-Limit prüfen.',
  },
  fr: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'Détecteur instantané d’arnaques et de liens phishing',
    subtitle: 'Vérifiez e-mails, factures, liens et SMS suspects en langage simple (< 3s).',
    cats: {
      business: 'Factures & B2B',
      links: 'Liens & Domaines',
      messages: 'SMS & Messages',
      jobs: 'Emplois & Offres',
      marketplace: 'Annonces & Paiements',
    },
    placeholder: 'Collez un lien, e-mail, facture ou SMS suspect ici (jusqu’à 2 000 caractères)...',
    pasteBtn: 'Coller',
    sampleScamBtn: 'Test : Arnaque',
    sampleSafeBtn: 'Test : Sûr',
    checkBtn: 'Analyser les risques d’arnaque',
    checkingBtn: 'Analyse en cours...',
    riskLabel: 'Score de risque de fraude',
    flagsTitle: 'Signaux d’alerte détectés',
    adviceTitle: 'Action recommandée',
    linksTitle: 'Liens et domaines détectés',
    noSignals: 'Structure de domaine propre',
    statusSafe: 'SÛR • AUCUNE FRAUDE DÉTECTÉE',
    statusSuspicious: 'SUSPECT • SOYEZ PRUDENT',
    statusDanger: 'DANGER • RISQUE ÉLEVÉ D’ARNAQUE',
    sampleScamText: 'Facture urgente : votre compte Microsoft expire aujourd’hui. Confirmez sur http://rnicrosoft-billing-verify.top',
    sampleSafeText: 'Bonjour, voici le lien vers le dépôt officiel du projet : https://github.com.',
    errorFallback: 'Échec de l’analyse. Vérifiez votre connexion ou votre quota API.',
  },
  es: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'Escáner instantáneo de estafas y enlaces phishing',
    subtitle: 'Analiza correos, facturas, enlaces y SMS sospechosos en lenguaje claro (< 3s).',
    cats: {
      business: 'Facturas y B2B',
      links: 'Enlaces y Dominios',
      messages: 'SMS y Chats',
      jobs: 'Empleos y Ofertas',
      marketplace: 'Anuncios y Pagos',
    },
    placeholder: 'Pega aquí un enlace, correo, factura o SMS sospechoso (hasta 2.000 caracteres)...',
    pasteBtn: 'Pegar',
    sampleScamBtn: 'Probar Estafa',
    sampleSafeBtn: 'Probar Seguro',
    checkBtn: 'Escanear Estafa y Phishing',
    checkingBtn: 'Escaneando...',
    riskLabel: 'Nivel de riesgo de fraude',
    flagsTitle: 'Señales de alerta detectadas',
    adviceTitle: 'Acción recomendada',
    linksTitle: 'Enlaces y dominios detectados',
    noSignals: 'Estructura de dominio limpia',
    statusSafe: 'SEGURO • SIN SEÑALES DE ESTAFA',
    statusSuspicious: 'SOSPECHOSO • PROCEDA CON PRECAUCIÓN',
    statusDanger: 'PELIGRO • ALTO RIESGO DE ESTAFA',
    sampleScamText: 'Factura urgente: su suscripción de Microsoft vence hoy. Confirme en http://rnicrosoft-billing-verify.top',
    sampleSafeText: 'Hola equipo, aquí tienen el enlace al repositorio oficial: https://github.com.',
    errorFallback: 'Error en la inspección. Revisa tu conexión o cuota de clave API.',
  },
  it: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'Scanner istantaneo anti-truffa e link phishing',
    subtitle: 'Controlla email, fatture, link e SMS sospetti in linguaggio semplice (< 3s).',
    cats: {
      business: 'Fatture & B2B',
      links: 'Link & Domini',
      messages: 'SMS & Chat',
      jobs: 'Lavoro & Offerte',
      marketplace: 'Annunci & Pagamenti',
    },
    placeholder: 'Incolla qui un link, email, fattura o SMS sospetto (fino a 2.000 caratteri)...',
    pasteBtn: 'Incolla',
    sampleScamBtn: 'Test Truffa',
    sampleSafeBtn: 'Test Sicuro',
    checkBtn: 'Scansiona per truffe e phishing',
    checkingBtn: 'Scansione...',
    riskLabel: 'Indice di rischio frode',
    flagsTitle: 'Segnali di allarme rilevati',
    adviceTitle: 'Azione consigliata',
    linksTitle: 'Link e domini rilevati',
    noSignals: 'Struttura del dominio pulita',
    statusSafe: 'SICURO • NESSUNA TRUFFA RILEVATA',
    statusSuspicious: 'SOSPETTO • PROCEDI CON CAUTELA',
    statusDanger: 'PERICOLO • ALTO RISCHIO DI TRUFFA',
    sampleScamText: 'Fattura urgente: il tuo abbonamento Microsoft scade oggi. Conferma su http://rnicrosoft-billing-verify.top',
    sampleSafeText: 'Ciao team, ecco il link al repository ufficiale del progetto: https://github.com.',
    errorFallback: 'Controllo non riuscito. Verifica la connessione o la quota API.',
  },
  ja: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: '詐欺・フィッシングリンク即時スキャナー',
    subtitle: '不審なメール、請求書、URL、SMSをわかりやすい言葉で3秒以内に診断します。',
    cats: {
      business: '請求書・法人取引',
      links: 'URL・ドメイン',
      messages: 'SMS・メッセージ',
      jobs: '求人・副業案件',
      marketplace: 'フリマ・決済リンク',
    },
    placeholder: '不審なURL、メール、請求書、SMSを貼り付けてください（最大2,000文字）...',
    pasteBtn: '貼り付け',
    sampleScamBtn: '詐欺テスト',
    sampleSafeBtn: '安全テスト',
    checkBtn: '詐欺・フィッシングを診断する',
    checkingBtn: '診断中...',
    riskLabel: '詐欺リスクスコア',
    flagsTitle: '検出された危険サイン',
    adviceTitle: '推奨される対処法',
    linksTitle: '検出されたリンクとドメイン',
    noSignals: '不審なドメイン偽装なし',
    statusSafe: '安全 • 詐欺の兆候はありません',
    statusSuspicious: '要注意 • 慎重に確認してください',
    statusDanger: '危険 • 詐欺の可能性が極めて高い',
    sampleScamText: '【緊急】Microsoftアカウントの支払いが確認できません。本日中に http://rnicrosoft-billing-verify.top から更新してください。',
    sampleSafeText: 'お疲れ様です。公式プロジェクトリポジトリのURLを共有します：https://github.com',
    errorFallback: '診断に失敗しました。通信環境またはAPIキーの上限をご確認ください。',
  },
  zh: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: '即时反诈骗与钓鱼链接检测器',
    subtitle: '用通俗易懂的语言，3秒内识别可疑邮件、账单、链接、短信或兼职骗局。',
    cats: {
      business: '账单与商务往来',
      links: '链接与域名',
      messages: '短信与聊天',
      jobs: '招聘与兼职',
      marketplace: '二手交易与支付',
    },
    placeholder: '在此粘贴可疑链接、邮件、账单或短信内容（最多2000字符）...',
    pasteBtn: '粘贴',
    sampleScamBtn: '测试诈骗链接',
    sampleSafeBtn: '测试安全文本',
    checkBtn: '立即检测诈骗与钓鱼风险',
    checkingBtn: '正在检测...',
    riskLabel: '欺诈风险评分',
    flagsTitle: '发现的风险信号',
    adviceTitle: '建议采取的行动',
    linksTitle: '检测到的链接与域名',
    noSignals: '域名结构正常',
    statusSafe: '安全 • 未发现欺诈迹象',
    statusSuspicious: '可疑 • 请谨慎核实',
    statusDanger: '危险 • 极高诈骗风险',
    sampleScamText: '紧急账单通知：您的企业账户今日到期，请立即访问 http://rnicrosoft-billing-verify.top 完成付款以免停用。',
    sampleSafeText: '大家好，这是项目官方代码仓库的链接：https://github.com，请查收。',
    errorFallback: '检测失败，请检查网络连接或 API 密钥配额。',
  },
  ko: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: '실시간 스캠 및 피싱 링크 탐지기',
    subtitle: '의심스러운 이메일, 청구서, 링크, 문자 메시지를 쉬운 언어로 3초 내에 분석합니다.',
    cats: {
      business: '청구서 및 B2B',
      links: '링크 및 도메인',
      messages: '문자 및 메신저',
      jobs: '채용 및 부업 제안',
      marketplace: '중고거래 및 결제',
    },
    placeholder: '의심스러운 링크, 이메일, 청구서 또는 문자를 붙여넣으세요 (최대 2,000자)...',
    pasteBtn: '붙여넣기',
    sampleScamBtn: '스캠 테스트',
    sampleSafeBtn: '안전 테스트',
    checkBtn: '스캠 및 피싱 정밀 검사',
    checkingBtn: '검사 중...',
    riskLabel: '사기 위험도 점수',
    flagsTitle: '탐지된 위험 신호',
    adviceTitle: '권장 조치 사항',
    linksTitle: '탐지된 링크 및 도메인',
    noSignals: '정상적인 도메인 구조',
    statusSafe: '안전 • 사기 징후 없음',
    statusSuspicious: '의심 • 주의가 필요합니다',
    statusDanger: '위험 • 높은 사기 위험',
    sampleScamText: '[긴급 청구서] Microsoft 구독이 오늘 만료됩니다. 정지를 피하려면 http://rnicrosoft-billing-verify.top 에서 결제하세요.',
    sampleSafeText: '안녕하세요, 공식 프로젝트 저장소 링크를 공유드립니다: https://github.com',
    errorFallback: '검사에 실패했습니다. 네트워크 연결 또는 API 키 한도를 확인해 주세요.',
  },
  th: {
    badge: 'ATOL SCAM & LINK INSPECTOR',
    title: 'เครื่องมือสแกนลิงก์ฟิชชิ่งและกลโกงทันที',
    subtitle: 'ตรวจสอบอีเมล ใบแจ้งหนี้ ลิงก์ หรือ SMS ต้องสงสัยด้วยภาษาที่เข้าใจง่าย (< 3 วินาที)',
    cats: {
      business: 'ใบแจ้งหนี้และ B2B',
      links: 'ลิงก์และโดเมน',
      messages: 'SMS และแชท',
      jobs: 'งานและรายได้เสริม',
      marketplace: 'ประกาศขายและการชำระเงิน',
    },
    placeholder: 'วางลิงก์ อีเมล ใบแจ้งหนี้ หรือข้อความต้องสงสัยที่นี่ (สูงสุด 2,000 ตัวอักษร)...',
    pasteBtn: 'วางข้อความ',
    sampleScamBtn: 'ทดสอบลิงก์โกง',
    sampleSafeBtn: 'ทดสอบข้อความปลอดภัย',
    checkBtn: 'สแกนหาการหลอกลวงและฟิชชิ่ง',
    checkingBtn: 'กำลังสแกน...',
    riskLabel: 'ระดับความเสี่ยงการหลอกลวง',
    flagsTitle: 'สัญญาณอันตรายที่พบ',
    adviceTitle: 'คำแนะนำที่ควรทำทันที',
    linksTitle: 'ลิงก์และโดเมนที่ตรวจพบ',
    noSignals: 'โครงสร้างโดเมนปกติ',
    statusSafe: 'ปลอดภัย • ไม่พบสัญญาณหลอกลวง',
    statusSuspicious: 'น่าสงสัย • โปรดระมัดระวัง',
    statusDanger: 'อันตราย • ความเสี่ยงถูกหลอกลวงสูง',
    sampleScamText: 'แจ้งเตือนด่วน: บัญชี Microsoft ของคุณจะหมดอายุวันนี้ ยืนยันการชำระเงินที่ http://rnicrosoft-billing-verify.top',
    sampleSafeText: 'สวัสดีทีมงาน นี่คือลิงก์ไปยังคลังข้อมูลอย่างเป็นทางการของโปรเจกต์: https://github.com',
    errorFallback: 'การตรวจสอบล้มเหลว โปรดตรวจสอบการเชื่อมต่อหรือโควตาคีย์ API',
  },
};
export const ScamInspector: React.FC<ScamInspectorProps> = ({ lang, accessKey }) => {
  const t = COPY[lang] || COPY.en;
  const [category, setCategory] = useState<ScamCategory>('business');
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScamCheckResponse | null>(null);

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        setInputText(clip.slice(0, 2000));
        setErrorMsg(null);
      }
    } catch {
      // Clipboard permission may be restricted by browser
    }
  };

  const handleScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setErrorMsg(null);

    try {
    const apiBase = ((import.meta as { env?: Record<string, string> }).env?.VITE_API_URL || '').replace(/\/+$/, '');
    const storedKey =
        accessKey ||
        (typeof window !== 'undefined'
          ? sessionStorage.getItem('afw_access_key') || localStorage.getItem('afw_access_key') || ''
          : '');


      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (storedKey.trim()) {
        headers['X-API-Key'] = storedKey.trim();
      }

      const res = await fetch(`${apiBase}/api/scam-guard/check`, {

        method: 'POST',
        headers,
        body: JSON.stringify({
          text: trimmed,
          category,
          lang: lang || 'auto',
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(typeof data?.detail === 'string' ? data.detail : t.errorFallback);
      }

      setResult(data as ScamCheckResponse);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.errorFallback);
    } finally {
      setLoading(false);
    }
  };

  const riskPalette =
    result?.risk_level === 'DANGER'
      ? {
          border: 'rgba(248, 113, 113, 0.55)',
          bg: 'rgba(127, 29, 29, 0.28)',
          accent: '#f87171',
          bar: '#ef4444',
          statusText: t.statusDanger,
        }
      : result?.risk_level === 'SUSPICIOUS'
      ? {
          border: 'rgba(251, 191, 36, 0.55)',
          bg: 'rgba(120, 53, 15, 0.28)',
          accent: '#fbbf24',
          bar: '#f59e0b',
          statusText: t.statusSuspicious,
        }
      : {
          border: 'rgba(52, 211, 153, 0.5)',
          bg: 'rgba(6, 78, 59, 0.25)',
          accent: '#34d399',
          bar: '#10b981',
          statusText: t.statusSafe,
        };

  return (
    <section
      aria-label={t.badge}
      style={{
        marginTop: 14,
        marginBottom: 20,
        padding: '18px',
        borderRadius: 16,
        border: '1px solid rgba(56, 189, 248, 0.28)',
        background: 'linear-gradient(180deg, rgba(11, 19, 38, 0.94), rgba(6, 9, 19, 0.98))',
        boxShadow: '0 16px 40px rgba(2, 6, 23, 0.55)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.07em',
            color: '#38bdf8',
            textTransform: 'uppercase',
          }}
        >
          <ShieldCheck size={15} />
          {t.badge}
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            fontSize: 10.5,
            fontWeight: 700,
            padding: '4px 10px',
            borderRadius: 999,
            border: '1px solid rgba(56, 189, 248, 0.35)',
            color: '#bae6fd',
            background: 'rgba(56, 189, 248, 0.12)',
            lineHeight: 1.2,
          }}
        >
          PRO &amp; FREE READY
        </span>
      </div>

      <h2
        style={{
          margin: '0 0 6px',
          fontSize: 20,
          fontWeight: 900,
          lineHeight: 1.22,
          letterSpacing: '-0.02em',
          background: 'linear-gradient(90deg, #34d399 0%, #10b981 55%, #2dd4bf 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        {t.title}
      </h2>
      <p style={{ margin: '0 0 14px', fontSize: 13, lineHeight: 1.45, color: '#94a3b8' }}>
        {t.subtitle}
      </p>

      
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          marginBottom: 12,
        }}
      >
        {(Object.keys(t.cats) as ScamCategory[]).map((catKey) => {
          const active = category === catKey;
          const isFullWidth = catKey === 'marketplace';
          return (
            <button
              key={catKey}
              type="button"
              onClick={() => setCategory(catKey)}
              style={{
                gridColumn: isFullWidth ? '1 / -1' : undefined,
                width: '100%',
                padding: '9px 10px',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'center',
                border: active ? '1px solid #38bdf8' : '1px solid rgba(56, 189, 248, 0.22)',
                background: active ? 'rgba(56, 189, 248, 0.18)' : 'rgba(15, 23, 42, 0.65)',
                color: active ? '#e0f2fe' : '#94a3b8',
              }}
            >
              {t.cats[catKey]}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            width: '100%',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setInputText(t.sampleScamText);
              setResult(null);
              setErrorMsg(null);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              width: '100%',
              padding: '9px 10px',
              borderRadius: 9,
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              border: '1px solid rgba(248, 113, 113, 0.4)',
              background: 'rgba(248, 113, 113, 0.12)',
              color: '#fca5a5',
            }}
          >
            <AlertTriangle size={13} />
            <span>{t.sampleScamBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInputText(t.sampleSafeText);
              setResult(null);
              setErrorMsg(null);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              width: '100%',
              padding: '9px 10px',
              borderRadius: 9,
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              border: '1px solid rgba(52, 211, 153, 0.4)',
              background: 'rgba(52, 211, 153, 0.12)',
              color: '#6ee7b7',
            }}
          >
            <Sparkles size={13} />
            <span>{t.sampleSafeBtn}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handlePaste}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            width: '100%',
            padding: '9px 12px',
            borderRadius: 9,
            fontSize: 12.5,
            fontWeight: 700,
            cursor: 'pointer',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            background: 'rgba(56, 189, 248, 0.12)',
            color: '#7dd3fc',
          }}
        >
          <ClipboardPaste size={14} />
          <span>{t.pasteBtn}</span>
        </button>
      </div>


      <form onSubmit={handleScan}>
        <textarea
          rows={4}
          maxLength={2000}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={t.placeholder}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            padding: '12px',
            borderRadius: 12,
            border: '1px solid rgba(56, 189, 248, 0.28)',
            background: 'rgba(5, 8, 20, 0.9)',
            color: '#f8fafc',
            fontSize: 13.5,
            lineHeight: 1.45,
            resize: 'vertical',
            marginBottom: 10,
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>{inputText.length} / 2000</span>
          <button
            type="submit"
            disabled={loading || !inputText.trim()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '11px 18px',
              borderRadius: 11,
              border: 'none',
              background: loading || !inputText.trim() ? 'rgba(56, 189, 248, 0.25)' : 'linear-gradient(135deg, #0284c7, #38bdf8)',
              color: loading || !inputText.trim() ? '#94a3b8' : '#04101d',
              fontSize: 13.5,
              fontWeight: 800,
              cursor: loading || !inputText.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? <Loader2 size={16} /> : <ShieldCheck size={16} />}
            {loading ? t.checkingBtn : t.checkBtn}
          </button>
        </div>
      </form>
      {errorMsg && (
        <div
          style={{
            marginTop: 14,
            padding: '12px 14px',
            borderRadius: 12,
            border: '1px solid rgba(248, 113, 113, 0.45)',
            background: 'rgba(127, 29, 29, 0.25)',
            color: '#fecaca',
            fontSize: 13,
          }}
        >
          {errorMsg}
        </div>
      )}

      {result && (
        <div
          style={{
            marginTop: 16,
            padding: '16px',
            borderRadius: 14,
            border: `1.5px solid ${riskPalette.border}`,
            background: riskPalette.bg,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 800,
                color: riskPalette.accent,
                letterSpacing: '0.04em',
              }}
            >
              {result.risk_level === 'SAFE' ? <CheckCircle2 size={16} /> : <ShieldAlert size={16} />}
              {riskPalette.statusText}
            </span>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>
              {result.duration_ms} ms {result.cached ? '• CACHED' : ''}
            </span>
          </div>

          <div style={{ fontSize: 16, fontWeight: 800, color: '#f8fafc', marginBottom: 10 }}>
            {result.scam_type}
          </div>

          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: '#cbd5e1', marginBottom: 5 }}>
              <span>{t.riskLabel}</span>
              <span style={{ color: riskPalette.accent }}>{result.scam_score} / 100%</span>
            </div>
            <div style={{ height: 8, borderRadius: 999, background: 'rgba(15, 23, 42, 0.8)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.min(100, Math.max(4, result.scam_score))}%`,
                  height: '100%',
                  background: riskPalette.bar,
                  borderRadius: 999,
                  transition: 'width 0.35s ease',
                }}
              />
            </div>
          </div>

          {result.red_flags && result.red_flags.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#cbd5e1', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {t.flagsTitle}
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, color: '#f1f5f9', fontSize: 13, lineHeight: 1.5 }}>
                {result.red_flags.map((flag, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>
                    {flag}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(5, 8, 20, 0.65)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              marginBottom: result.links && result.links.length > 0 ? 12 : 0,
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#7dd3fc', marginBottom: 3, textTransform: 'uppercase' }}>
              {t.adviceTitle}
            </div>
            <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.45 }}>{result.advice}</div>
          </div>

          {result.links && result.links.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 800, color: '#cbd5e1', marginBottom: 6, textTransform: 'uppercase' }}>
                <Link2 size={13} />
                {t.linksTitle}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {result.links.map((lk, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 9,
                      background: 'rgba(5, 8, 20, 0.75)',
                      border: lk.signals.length > 0 ? '1px solid rgba(248, 113, 113, 0.45)' : '1px solid rgba(56, 189, 248, 0.2)',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, color: '#bae6fd', wordBreak: 'break-all' }}>
                      <ExternalLink size={12} />
                      <span>{lk.domain}</span>
                    </div>
                    <div style={{ marginTop: 3, fontSize: 11.5, color: lk.signals.length > 0 ? '#fca5a5' : '#6ee7b7' }}>
                      {lk.signals.length > 0 ? lk.signals.join(' • ') : t.noSignals}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12, paddingTop: 10, borderTop: '1px solid rgba(148, 163, 184, 0.16)' }}>
                <button
              type="button"
              onClick={(e) => {
                const btn = e.currentTarget;
                const rep = `=== ATOL SCAM GUARD REPORT ===\nStatus: ${result.risk_level} (${result.scam_score}/100)\nType: ${result.scam_type}\nAdvice: ${result.advice}${result.red_flags?.length ? '\n\nRed Flags:\n' + result.red_flags.map((f) => `- ${f}`).join('\n') : ''}${result.links?.length ? '\n\nLinks:\n' + result.links.map((l) => `- ${l.domain} (${l.signals.length ? l.signals.join(', ') : 'Clean'})`).join('\n') : ''}`;
                const fallbackCopy = () => {
                  const ta = document.createElement('textarea');
                  ta.value = rep;
                  ta.style.position = 'fixed';
                  ta.style.opacity = '0';
                  document.body.appendChild(ta);
                  ta.focus();
                  ta.select();
                  try { document.execCommand('copy'); } catch {}
                  document.body.removeChild(ta);
                };
                if (navigator.clipboard?.writeText) {
                  navigator.clipboard.writeText(rep).catch(fallbackCopy);
                } else {
                  fallbackCopy();
                }
                btn.textContent = '✅ Copied!';
                btn.style.borderColor = '#34d399';
                btn.style.color = '#6ee7b7';
                setTimeout(() => {
                  btn.textContent = '📋 Copy';
                  btn.style.borderColor = 'rgba(148, 163, 184, 0.35)';
                  btn.style.color = '#e2e8f0';
                }, 1800);
              }}
              style={{ padding: '6px 11px', borderRadius: 8, border: '1px solid rgba(148, 163, 184, 0.35)', background: 'rgba(15, 23, 42, 0.88)', color: '#e2e8f0', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              📋 Copy
            </button>

            <button
              type="button"
              onClick={() => {
                const rep = `=== ATOL SCAM GUARD REPORT ===\nStatus: ${result.risk_level} (${result.scam_score}/100)\nType: ${result.scam_type}\nAdvice: ${result.advice}${result.red_flags?.length ? '\n\nRed Flags:\n' + result.red_flags.map((f) => `- ${f}`).join('\n') : ''}${result.links?.length ? '\n\nLinks:\n' + result.links.map((l) => `- ${l.domain} (${l.signals.length ? l.signals.join(', ') : 'Clean'})`).join('\n') : ''}`;
                const b = new Blob([rep], { type: 'text/plain;charset=utf-8' });
                const u = URL.createObjectURL(b);
                const a = document.createElement('a');
                a.href = u;
                a.download = `atol-scam-report-${result.request_id || Date.now()}.txt`;
                a.click();
                URL.revokeObjectURL(u);
              }}
              style={{ padding: '6px 11px', borderRadius: 8, border: '1px solid rgba(56, 189, 248, 0.35)', background: 'rgba(15, 23, 42, 0.88)', color: '#7dd3fc', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              ⬇️ Download
            </button>
            <button
              type="button"
              onClick={() => {
                const rep = `=== ATOL SCAM GUARD REPORT ===\nStatus: ${result.risk_level} (${result.scam_score}/100)\nType: ${result.scam_type}\nAdvice: ${result.advice}${result.red_flags?.length ? '\n\nRed Flags:\n' + result.red_flags.map((f) => `- ${f}`).join('\n') : ''}${result.links?.length ? '\n\nLinks:\n' + result.links.map((l) => `- ${l.domain} (${l.signals.length ? l.signals.join(', ') : 'Clean'})`).join('\n') : ''}`;
                if (navigator.share) {
                  void navigator.share({ title: 'ATOL Scam & Link Guard Report', text: rep }).catch(() => {});
                } else {
                  void navigator.clipboard?.writeText(rep);
                }
              }}
              style={{ padding: '6px 11px', borderRadius: 8, border: '1px solid rgba(52, 211, 153, 0.35)', background: 'rgba(15, 23, 42, 0.88)', color: '#6ee7b7', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              🔗 Share
            </button>
          </div>

        </div>
      )}
    </section>
  );
};

export default ScamInspector;
