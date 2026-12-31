'use strict';

/* ============ Costanti e utilità ============ */
const SCHEMA_VERSION = 5;
// type 'week': limite settimanale che riparte ogni lunedì · 'fund': quota settimanale che si accumula · 'year': tetto dell'anno solare
const CATS = [
  { key: 'macchina', label: 'Macchina', type: 'week' },
  { key: 'altro', label: 'Quotidiano', type: 'week' },
  { key: 'regali', label: 'Regali', type: 'fund' },
  { key: 'viaggi', label: 'Viaggi e feste', type: 'fund' },
  { key: 'vestiti', label: 'Vestiti e scarpe', short: 'Vestiti', type: 'fund' },
  { key: 'ita', label: 'ita', type: 'year' },
  { key: 'scuola', label: 'Scuola', type: 'year' }
];
const WEEK_CATS = CATS.filter((c) => c.type === 'week');
const FUND_CATS = CATS.filter((c) => c.type === 'fund');
const YEAR_CATS = CATS.filter((c) => c.type === 'year');
const WEEKLY_KEYS = [...WEEK_CATS, ...FUND_CATS].map((c) => c.key); // voci con un importo a settimana (settings.budgets)
// Icone disegnate a tratto, una per voce
const ICONS = {
  macchina: '<path d="M5 16.5H3.2v-4.6l2-4.9A2 2 0 0 1 7 5.7h10a2 2 0 0 1 1.8 1.3l2 4.9v4.6H19M9.6 16.5h4.8M3.6 11.7h16.8"/><circle cx="7.3" cy="16.7" r="2.1"/><circle cx="16.7" cy="16.7" r="2.1"/>',
  altro: '<path d="M4.5 9.5h11.5V15a5 5 0 0 1-5 5H9.5a5 5 0 0 1-5-5zM16 11h1.6a2.6 2.6 0 0 1 0 5.2H16M8 3.5v2.8M12.5 3.5v2.8"/>',
  regali: '<path d="M4.5 11.5h15V20h-15zM3.3 7.7h17.4v3.8H3.3zM12 7.7V20M12 7.7C9.3 7.7 7.3 6.8 7.3 5.2S9.2 3 10.2 3.9 12 7.7 12 7.7zM12 7.7c2.7 0 4.7-.9 4.7-2.5S14.8 3 13.8 3.9 12 7.7 12 7.7z"/>',
  viaggi: '<rect x="3.8" y="8" width="16.4" height="12" rx="2.6"/><path d="M8.7 8V5.7A1.7 1.7 0 0 1 10.4 4h3.2a1.7 1.7 0 0 1 1.7 1.7V8M8.7 12v4M15.3 12v4"/>',
  vestiti: '<path d="M8.6 4 3.9 6.5 2.7 11l3.3.9V20h12v-8.1l3.3-.9-1.2-4.5L15.4 4a3.5 3.5 0 0 1-6.8 0z"/>',
  ita: '<path d="M3.2 13.9 14.6 7.1l2.5 4.3L5.7 18.1zM14.6 7.1l2.3-1.4 3.3 5.7-3.1 0M11.3 14.9 8.2 21M11.9 14.6 15 21"/>',
  scuola: '<path d="M2.5 9.6 12 5.2l9.5 4.4L12 14zM6.5 11.6V16c0 1.5 2.5 2.8 5.5 2.8s5.5-1.3 5.5-2.8v-4.4M21.5 9.6V15"/>',
  up: '<path d="M12 19V5.5M6.5 11 12 5.5 17.5 11"/>', down: '<path d="M12 5v13.5M6.5 13l5.5 5.5 5.5-5.5"/>', equal: '<path d="M5.5 9.5h13M5.5 14.5h13"/>',
  loop: '<path d="M17 3l3 3-3 3M4 11.5V10a4 4 0 0 1 4-4h12M7 21l-3-3 3-3M20 12.5V14a4 4 0 0 1-4 4H4"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5"/>'
};
document.querySelectorAll('[data-ico]').forEach((el) => { el.outerHTML = `<span class="chip t-${el.dataset.type}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[el.dataset.ico]}</svg></span>`; });
const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const chip = (cat) => `<span class="chip t-${CATS.find((c) => c.key === cat).type}">${icon(cat)}</span>`;
const plainChip = (name, cls = '') => `<span class="chip ${cls}">${icon(name)}</span>`;
const share = (part, whole) => (whole > 0 ? Math.min(100, Math.max(0, (part / whole) * 100)) : 0);
const catLabel = (key) => CATS.find((c) => c.key === key).label;
// Quote del piano 2027 (31/12/2026). Si parte da zero venerdì 1 gennaio 2027.
const PLAN_START = '2027-01-01';
const PLAN_STEPS = [
  { from: PLAN_START, regali: 775, viaggi: 1250, vestiti: 575 },
  { from: '2027-08-30', regali: 775, viaggi: 150, vestiti: 575 }
];
const PLAN_YEARLY = { from: 2027, ita: 30000, scuola: 6222 };
const ITA_RECURRING = ['rec-sito', 'rec-oggetti']; // ricorrenti che scalano da sole dal tetto di ita
const FREQS = {
  monthly: { label: 'Mensile', months: 1, per: 'al mese' },
  quarterly: { label: 'Trimestrale', months: 3, per: 'ogni 3 mesi' },
  fourmonthly: { label: 'Ogni 4 mesi', months: 4, per: 'ogni 4 mesi' },
  yearly: { label: 'Annuale', months: 12, per: 'all’anno' }
};
const DEFAULT_SOURCES = ['Etsy', 'Vendita stampa', 'Altro'];
const MOVE_LABELS = { initial: 'Saldo iniziale', manual: 'Manuale', income: 'Guadagno', align: 'Allineamento' };
const ARCHIVED_KINDS = ['week', 'adjust']; // chiusure e rettifiche della v2: conservate in piggy.archive, fuori dal saldo
const MAX_CENTS = 100000000; // 1.000.000 €
const INITIAL_MOVE_ID = 'saldo-iniziale';
const MONTHS_SHORT = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const MONTHS_LONG = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

const eur = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
const eurSigned = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', signDisplay: 'exceptZero', useGrouping: 'always' });
const numFmt = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 });
const fmtEur = (cents) => eur.format(cents / 100);
const fmtSigned = (cents) => eurSigned.format(cents / 100);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const pad = (n) => String(n).padStart(2, '0');
const toStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromStr = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = fromStr(s); d.setDate(d.getDate() + n); return toStr(d); };
const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toStr(fromStr(s)) === s;
function mondayOf(s) {
  const d = fromStr(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return toStr(d);
}
// Settimane dal lunedì alla domenica. Unica eccezione: quella del 28 dicembre 2026 si divide in due (28-31 dicembre e 1-3 gennaio),
// così il piano 2027 riparte da zero il 1° gennaio. weekOf = primo giorno, weekEnd = ultimo giorno, nextWeek = inizio di quella dopo.
const weekOf = (d) => { const m = mondayOf(d); return m < PLAN_START && d >= PLAN_START ? PLAN_START : m; };
const weekEnd = (ws) => { const e = addDays(mondayOf(ws), 6); return ws < PLAN_START && e >= PLAN_START ? addDays(PLAN_START, -1) : e; };
const nextWeek = (ws) => addDays(weekEnd(ws), 1);
const daysInMonth = (y, m0) => new Date(y, m0 + 1, 0).getDate();
const monthDate = (y, m0, d) => `${String(y).padStart(4, '0')}-${pad(m0 + 1)}-${pad(Math.min(d, daysInMonth(y, m0)))}`;
const diffDays = (a, b) => Math.round((fromStr(b) - fromStr(a)) / 86400000);
const roundDiv = (a, b) => Math.floor((2 * a + b) / (2 * b)); // a/b arrotondato al centesimo, solo interi positivi

// Data "oggi" (con possibilità di simulazione per test: ?oggi=2026-10-12).
// In modalità test i dati vivono in una chiave separata: quelli veri non vengono mai toccati.
const TEST_DATE = (() => {
  const fake = new URLSearchParams(location.search).get('oggi');
  return isDateStr(fake) ? fake : null;
})();
const todayStr = () => TEST_DATE || toStr(new Date());

const shortDate = (s) => fromStr(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
const longDate = (s) => fromStr(s).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
const fullDate = (s) => fromStr(s).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });

// Importo testuale -> centesimi (accetta virgola o punto). null se non valido.
function parseAmount(text) {
  let t = String(text).trim().replace(/\s/g, '').replace('€', '').replace(',', '.');
  if (!/^\d*\.?\d{0,2}$/.test(t) || t === '' || t === '.') return null;
  const [int, frac = ''] = t.split('.');
  const cents = (parseInt(int || '0', 10) * 100) + parseInt((frac + '00').slice(0, 2), 10);
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}
// Totale reale per l'allineamento: come sopra, ma accetta anche zero, il segno meno e i punti delle migliaia (8.740,89). null se non valido.
function parseTotal(text) {
  let t = String(text).trim().replace(/\s/g, '').replace('€', '').replace('−', '-');
  const negative = t.startsWith('-');
  if (negative) t = t.slice(1);
  if (/^\d{1,3}(\.\d{3})+(,\d{0,2})?$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  if (!/^\d*\.?\d{0,2}$/.test(t) || t === '' || t === '.') return null;
  const [int, frac = ''] = t.split('.');
  const cents = (parseInt(int || '0', 10) * 100) + parseInt((frac + '00').slice(0, 2), 10);
  if (cents > MAX_CENTS) return null;
  return negative && cents !== 0 ? -cents : cents;
}
const centsToInput = (c) => (c / 100).toFixed(2).replace('.', ',');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const isFreq = (f) => Object.prototype.hasOwnProperty.call(FREQS, f);

/* ============ Dati ============ */
const REAL_KEY = 'budget-settimanale';
const STORAGE_KEY = TEST_DATE ? 'budget-settimanale-test' : REAL_KEY;
const BACKUP_V1_KEY = 'budget-settimanale-backup-v1';                 // copia dei dati prima della migrazione 1 → 2
const BACKUP_V2_KEY = 'budget-settimanale-backup-v2';                 // copia dei dati prima della migrazione 2 → 3
const BACKUP_V3_KEY = 'budget-settimanale-backup-v3';                 // copia dei dati prima della migrazione 3 → 4
const BACKUP_V4_KEY = 'budget-settimanale-backup-v4';                 // copia dei dati prima della migrazione 4 → 5
const BACKUP_LAST_KEY = TEST_DATE ? 'budget-settimanale-backup-ultimo-test' : 'budget-settimanale-backup-ultimo'; // prima di import/cancellazione
const CORRUPT_KEY = 'budget-settimanale-illeggibile';                  // dati non leggibili, conservati intatti
const LAST_CAT_KEY = 'budget-last-cat';
const LAST_SOURCE_KEY = 'budget-last-source';

const safeGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch (_) { return false; } };

// Valori iniziali richiesti: Abbonamenti il 1° del mese, Sito a giugno, Oggetti in vendita ogni 3 mesi.
function seedRecurring() {
  return [
    { id: 'rec-abbonamenti', name: 'Abbonamenti', amount: 2400, freq: 'monthly', renewal: '2026-11-01', active: true, toConfirm: false },
    { id: 'rec-sito', name: 'Sito', amount: 20000, freq: 'yearly', renewal: '2027-06-01', active: true, toConfirm: true },
    { id: 'rec-oggetti', name: 'Oggetti in vendita', amount: 3000, freq: 'quarterly', renewal: '2026-11-01', active: true, toConfirm: true }
  ];
}
// Rinnovi Etsy reali: 8 inserzioni × 0,21 € = 1,68 € ogni 4 mesi, dal 1/1/2027. Le scadenze fino al 31/12/2026
// restano con i valori di prima (r.past). Se la voce è già stata cambiata a mano non si tocca.
function etsyRenewals(r) {
  if (!r || r.id !== 'rec-oggetti' || r.amount !== 3000 || r.freq !== 'quarterly') return r;
  return { ...r, amount: 168, freq: 'fourmonthly', renewal: '2027-01-01', toConfirm: false,
    past: [{ until: '2026-12-31', amount: r.amount, freq: r.freq, renewal: r.renewal }] };
}
const initialMovement = () => ({ id: INITIAL_MOVE_ID, kind: 'initial', date: '2026-10-04', amount: 2000, reason: 'Residuo settimana 28 set – 4 ott 2026' });
const v2Additions = () => ({
  recurring: seedRecurring(),
  incomes: [],
  sources: DEFAULT_SOURCES.slice(),
  piggy: { movements: [initialMovement()], archive: [], alignedAt: null, needsAlign: false }
});

// Aggiunge ai budget settimanali le quote dei fondi. Macchina e altro restano quelli già impostati.
function withPlan(budgets) {
  const list = budgets.map((b) => ({ ...b })).sort((a, b) => a.from.localeCompare(b.from));
  const lastBefore = (arr, from) => arr.reduce((cur, x) => (x.from <= from ? x : cur), null);
  for (const step of PLAN_STEPS) {
    if (list.some((b) => b.from === step.from)) continue;
    const cur = lastBefore(list, step.from) || list[0];
    list.push({ from: step.from, macchina: cur.macchina, altro: cur.altro });
    list.sort((a, b) => a.from.localeCompare(b.from));
  }
  return list.map((b) => {
    const { from, ...quotas } = lastBefore(PLAN_STEPS, b.from) || { regali: 0, viaggi: 0, vestiti: 0 };
    return { ...b, ...quotas };
  });
}
// I fondi partono dal 1° gennaio 2027; se si ricomincia da zero più tardi, dalla settimana in corso.
const newFundStart = () => { const w = weekOf(todayStr()); return w > PLAN_START ? w : PLAN_START; };

// Dati completamente vuoti (usato da "Cancella tutto")
function blankData() {
  return {
    version: SCHEMA_VERSION,
    settings: { budgets: withPlan([{ from: '0000-00-00', macchina: 2000, altro: 2000 }]), yearly: [{ ...PLAN_YEARLY }], fundStart: newFundStart() },
    expenses: [], incomes: [], sources: DEFAULT_SOURCES.slice(), recurring: [],
    piggy: { movements: [], archive: [], alignedAt: null, needsAlign: false }
  };
}
// Dati di una nuova installazione: vuoti + valori iniziali (ricorrenti e saldo iniziale del salvadanaio)
function seededData() { return { ...blankData(), ...v2Additions(), recurring: seedRecurring().map(etsyRenewals).map(linkIta) }; }
function linkIta(r) { return r && ITA_RECURRING.includes(r.id) ? { ...r, fund: 'ita' } : r; }

// Porta qualunque versione nota alla versione corrente. Lancia se non valido.
function migrate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('File non valido');
  if (typeof raw.version !== 'number') throw new Error('Versione dati mancante');
  if (!Number.isInteger(raw.version) || raw.version < 1) throw new Error('Versione dati non valida');
  if (raw.version > SCHEMA_VERSION) throw new Error('Dati creati da una versione più recente');
  let src = raw;
  // 1 → 2: spese e impostazioni restano identiche; si aggiungono ricorrenti, salvadanaio, guadagni.
  if (src.version === 1) src = { ...src, ...v2Additions(), version: 2 };
  // 2 → 3: il salvadanaio è il totale reale. Chiusure e rettifiche escono dal saldo e restano in archivio;
  // il saldo va riallineato (needsAlign fa comparire l'avviso finché non lo si fa).
  if (src.version === 2) {
    const p = src.piggy;
    if (!p || typeof p !== 'object' || !Array.isArray(p.movements)) throw new Error('Dati del salvadanaio mancanti');
    const archived = (m) => !!m && ARCHIVED_KINDS.includes(m.kind);
    src = { ...src, version: 3, piggy: { movements: p.movements.filter((m) => !archived(m)), archive: p.movements.filter(archived), alignedAt: null, needsAlign: true } };
  }
  // 3 → 4: la voce «Oggetti in vendita» passa al costo reale dei rinnovi Etsy, solo da gennaio 2027.
  if (src.version === 3) {
    if (!Array.isArray(src.recurring)) throw new Error('Elenco ricorrenti mancante');
    src = { ...src, version: 4, recurring: src.recurring.map(etsyRenewals) };
  }
  // 4 → 5: arrivano i fondi che si accumulano e i tetti annuali. Spese, guadagni e salvadanaio restano identici.
  if (src.version === 4) {
    if (!Array.isArray(src.recurring)) throw new Error('Elenco ricorrenti mancante');
    const old = readBudgets(src.settings, WEEK_CATS.map((c) => c.key));
    src = { ...src, version: 5, recurring: src.recurring.map(linkIta),
      settings: { budgets: withPlan(old), yearly: [{ ...PLAN_YEARLY }], fundStart: PLAN_START } };
  }
  return normalize(src);
}

const isCents = (n) => Number.isInteger(n) && n >= 0 && n <= MAX_CENTS;
// Budget settimanali validi, in ordine di data. Le quote mancanti dei fondi valgono zero.
function readBudgets(settings, keys) {
  const raw = settings && Array.isArray(settings.budgets) ? settings.budgets : [];
  const list = raw.filter((b) => b && (b.from === '0000-00-00' || isDateStr(b.from)) && isCents(b.macchina) && isCents(b.altro))
    .map((b) => ({ from: b.from, ...Object.fromEntries(keys.map((k) => [k, isCents(b[k]) ? b[k] : 0])) }));
  if (!list.length) return [{ from: '0000-00-00', ...Object.fromEntries(keys.map((k) => [k, WEEK_CATS.some((c) => c.key === k) ? 2000 : 0])) }];
  return list.sort((a, b) => a.from.localeCompare(b.from));
}

function normalize(raw) {
  const s = raw.settings || {};
  const budgets = readBudgets(s, WEEKLY_KEYS);
  let yearly = (Array.isArray(s.yearly) ? s.yearly : []).filter((y) => y && Number.isInteger(y.from) && YEAR_CATS.every((c) => isCents(y[c.key])))
    .map((y) => ({ from: y.from, ...Object.fromEntries(YEAR_CATS.map((c) => [c.key, y[c.key]])) })).sort((a, b) => a.from - b.from);
  if (!yearly.length) yearly = [{ ...PLAN_YEARLY }];
  const fundStart = isDateStr(s.fundStart) ? weekOf(s.fundStart) : PLAN_START;

  if (!Array.isArray(raw.expenses)) throw new Error('Elenco spese mancante');
  const expenses = raw.expenses.map((e) => {
    if (!e || !CATS.some((c) => c.key === e.cat) || !Number.isInteger(e.amount) || e.amount <= 0 || e.amount > MAX_CENTS || !isDateStr(e.date)) {
      throw new Error('Una o più spese non sono valide');
    }
    return { id: typeof e.id === 'string' && e.id ? e.id : uid(), cat: e.cat, amount: e.amount, note: String(e.note || '').slice(0, 80), date: e.date };
  });

  if (!Array.isArray(raw.recurring)) throw new Error('Elenco ricorrenti mancante');
  const recurring = raw.recurring.map((r) => {
    if (!r || typeof r.name !== 'string' || !r.name.trim() || !isFreq(r.freq) || !Number.isInteger(r.amount) || r.amount <= 0 || r.amount > MAX_CENTS || !isDateStr(r.renewal)) {
      throw new Error('Una o più spese ricorrenti non sono valide');
    }
    const rec = { id: typeof r.id === 'string' && r.id ? r.id : uid(), name: r.name.trim().slice(0, 40), amount: r.amount, freq: r.freq, renewal: r.renewal, active: r.active !== false, toConfirm: !!r.toConfirm };
    if (YEAR_CATS.some((c) => c.key === r.fund)) rec.fund = r.fund;
    if (Array.isArray(r.past) && r.past.length) {
      rec.past = r.past.map((p) => {
        if (!p || !isDateStr(p.until) || !isFreq(p.freq) || !Number.isInteger(p.amount) || p.amount <= 0 || p.amount > MAX_CENTS || !isDateStr(p.renewal)) {
          throw new Error('Una o più spese ricorrenti non sono valide');
        }
        return { until: p.until, amount: p.amount, freq: p.freq, renewal: p.renewal };
      }).sort((a, b) => a.until.localeCompare(b.until));
    }
    return rec;
  });

  if (!Array.isArray(raw.incomes)) throw new Error('Elenco guadagni mancante');
  const incomes = raw.incomes.map((i) => {
    if (!i || typeof i.source !== 'string' || !i.source.trim() || !Number.isInteger(i.amount) || i.amount <= 0 || i.amount > MAX_CENTS || !isDateStr(i.date)) {
      throw new Error('Uno o più guadagni non sono validi');
    }
    return { id: typeof i.id === 'string' && i.id ? i.id : uid(), amount: i.amount, source: i.source.trim().slice(0, 30), date: i.date, note: String(i.note || '').slice(0, 80), toPiggy: !!i.toPiggy };
  });

  const sources = [];
  const addSource = (name) => {
    const n = String(name || '').trim().slice(0, 30);
    if (n && !sources.some((x) => x.toLowerCase() === n.toLowerCase())) sources.push(n);
  };
  (Array.isArray(raw.sources) ? raw.sources : []).forEach(addSource);
  incomes.forEach((i) => addSource(i.source));
  if (!sources.length) DEFAULT_SOURCES.forEach(addSource);

  const p = raw.piggy;
  if (!p || typeof p !== 'object' || !Array.isArray(p.movements)) throw new Error('Dati del salvadanaio mancanti');
  const readMoves = (list, validKind) => {
    const seen = new Set();
    const out = [];
    list.forEach((m) => {
      if (!m || typeof m.id !== 'string' || !m.id || !validKind(m.kind) ||
          !isDateStr(m.date) || !Number.isInteger(m.amount) || m.amount === 0 || Math.abs(m.amount) > MAX_CENTS) {
        throw new Error('Uno o più movimenti del salvadanaio non sono validi');
      }
      if (seen.has(m.id)) return; // un movimento non può comparire due volte
      seen.add(m.id);
      const mv = { id: m.id, kind: m.kind, date: m.date, amount: m.amount, reason: String(m.reason || '').slice(0, 120) };
      if (typeof m.incomeId === 'string' && m.incomeId) mv.incomeId = m.incomeId;
      out.push(mv);
    });
    return out;
  };
  const movements = readMoves(p.movements, (k) => Object.prototype.hasOwnProperty.call(MOVE_LABELS, k));
  const archive = readMoves(Array.isArray(p.archive) ? p.archive : [], (k) => ARCHIVED_KINDS.includes(k));

  return { version: SCHEMA_VERSION, settings: { budgets, yearly, fundStart }, expenses, incomes, sources, recurring,
    piggy: { movements, archive, alignedAt: isDateStr(p.alignedAt) ? p.alignedAt : null, needsAlign: !!p.needsAlign } };
}

let storageOk = true;
let startupNotice = null;
let migratedAtLoad = false;
function load() {
  let txt = safeGet(STORAGE_KEY);
  if (!txt && TEST_DATE) txt = safeGet(REAL_KEY); // modalità test: parte da una copia (i dati veri restano intatti)
  if (!txt) return seededData();
  try {
    const parsed = JSON.parse(txt);
    const old = !!parsed && Number.isInteger(parsed.version) && parsed.version < SCHEMA_VERSION;
    // Prima di migrare: copia di sicurezza dei dati vecchi, una chiave per ogni versione
    let backupOk = true;
    if (old && !TEST_DATE) {
      const key = { 1: BACKUP_V1_KEY, 2: BACKUP_V2_KEY, 3: BACKUP_V3_KEY }[parsed.version] || BACKUP_V4_KEY;
      if (safeGet(key) === null && !safeSet(key, txt)) { backupOk = false; startupNotice = 'Attenzione: copia di sicurezza non riuscita'; }
    }
    const migrated = migrate(parsed);
    migratedAtLoad = old && backupOk; // migrazione riuscita e copia al sicuro: si riscrive lo storage con il formato nuovo
    return migrated;
  } catch (err) {
    console.warn('Dati non leggibili', err);
    if (!TEST_DATE) safeSet(CORRUPT_KEY, txt); // il testo originale resta salvato, non si perde nulla
    startupNotice = 'Dati non leggibili: ne ho conservato una copia';
    return seededData();
  }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); storageOk = true; return true; }
  catch (err) { storageOk = false; toast('Impossibile salvare i dati!'); return false; }
}
let data = load();

/* ============ Calcoli: settimana ============ */
function baseBudget(cat, weekStart) {
  let cur = data.settings.budgets[0];
  for (const b of data.settings.budgets) if (b.from <= weekStart) cur = b;
  return cur[cat];
}
function spentIn(cat, weekStart) {
  const end = weekEnd(weekStart);
  return data.expenses.reduce((t, e) => (e.cat === cat && e.date >= weekStart && e.date <= end ? t + e.amount : t), 0);
}
function firstWeek() {
  if (!data.expenses.length) return null;
  return weekOf(data.expenses.reduce((m, e) => (e.date < m ? e.date : m), data.expenses[0].date));
}
// Solo le voci settimanali (macchina e quotidiano): i fondi hanno i loro soldi e non entrano in questo limite.
function weekStats(weekStart) {
  const cats = WEEK_CATS.map((c) => {
    const budget = baseBudget(c.key, weekStart);
    const spent = spentIn(c.key, weekStart);
    return { ...c, budget, spent, remaining: budget - spent };
  });
  const budget = cats.reduce((t, c) => t + c.budget, 0);
  const spent = cats.reduce((t, c) => t + c.spent, 0);
  return { cats, budget, spent, net: budget - spent };
}
function statusOf(remaining, budget) {
  if (remaining < 0) return 'red';
  if (budget <= 0) return remaining > 0 ? 'green' : 'orange';
  return remaining / budget > 0.3 ? 'green' : 'orange';
}

/* ============ Calcoli: fondi ============ */
// Fondo che si accumula: tutte le quote dall'inizio alla settimana in corso, meno le spese della voce. Può andare sotto zero.
function fundStats(cat) {
  const start = data.settings.fundStart, ws = weekOf(todayStr());
  const quota = baseBudget(cat, ws > start ? ws : start);
  if (ws < start) return { started: false, start, quota };
  let accrued = 0;
  for (let w = start; w <= ws; w = nextWeek(w)) accrued += baseBudget(cat, w);
  const spent = data.expenses.reduce((t, e) => (e.cat === cat && e.date >= start ? t + e.amount : t), 0);
  return { started: true, start, quota, accrued, spent, available: accrued - spent };
}
// Tetto annuale: spese dell'anno più le ricorrenti collegate già scadute. «planned» = ricorrenti collegate ancora da pagare.
function yearFundStats(cat) {
  const today = todayStr(), year = Number(today.slice(0, 4));
  const list = data.settings.yearly;
  if (year < list[0].from) return { started: false, year: list[0].from, budget: list[0][cat] };
  const budget = list.reduce((cur, y) => (y.from <= year ? y : cur), list[0])[cat];
  const manual = data.expenses.reduce((t, e) => (e.cat === cat && e.date.startsWith(`${year}-`) ? t + e.amount : t), 0);
  let matured = 0, planned = 0;
  const names = [];
  for (const r of data.recurring) {
    if (r.fund !== cat || !r.active) continue;
    let left = 0;
    for (const c of charges(r, year)) { if (c.d <= today) matured += c.amount; else left += c.amount; }
    if (left) names.push(r.name);
    planned += left;
  }
  const spent = manual + matured;
  return { started: true, year, budget, spent, remaining: budget - spent, planned, names, free: budget - spent - planned };
}

/* ============ Calcoli: salvadanaio ============ */
// Il salvadanaio è il totale reale dei soldi: movimenti meno tutte le spese. Il budget settimanale è solo un limite.
const movesTotal = () => data.piggy.movements.reduce((t, m) => t + m.amount, 0);
const expensesTotal = () => data.expenses.reduce((t, e) => t + e.amount, 0);
const piggyBalance = () => movesTotal() - expensesTotal();

/* ============ Calcoli: ricorrenti ============ */
const yearlyCents = (r) => r.amount * (12 / FREQS[r.freq].months); // costo annuo (interi: ×12, ×4, ×3, ×1)
const monthlyEq = (yearly) => roundDiv(yearly, 12);
const weeklyEq = (yearly) => roundDiv(yearly, 52);

// Date di addebito in un dato anno (calcolate dalla data di rinnovo, sempre dall'àncora: nessuna deriva)
function occurrences(r, year) {
  const a = fromStr(r.renewal), step = FREQS[r.freq].months;
  const aIdx = a.getFullYear() * 12 + a.getMonth();
  const out = [];
  for (let m = 0; m < 12; m++) {
    if ((((year * 12 + m - aIdx) % step) + step) % step === 0) out.push(monthDate(year, m, a.getDate()));
  }
  return out;
}
// Addebiti di un anno con l'importo valido in quel momento: i periodi chiusi (r.past) non cambiano più
function charges(r, year) {
  const out = [];
  let after = '';
  for (const p of [...(r.past || []), { ...r, until: '9999-12-31' }]) {
    for (const d of occurrences(p, year)) if (d > after && d <= p.until) out.push({ d, amount: p.amount });
    after = p.until;
  }
  return out;
}
function nextDue(r, today) {
  const a = fromStr(r.renewal), t = fromStr(today), step = FREQS[r.freq].months;
  const aIdx = a.getFullYear() * 12 + a.getMonth();
  let idx = t.getFullYear() * 12 + t.getMonth();
  idx += (((aIdx - idx) % step) + step) % step;
  for (;;) {
    const d = monthDate(Math.floor(idx / 12), idx % 12, a.getDate());
    if (d >= today) return d;
    idx += step;
  }
}
const dueText = (d, today) => { const n = diffDays(today, d); return n === 0 ? 'oggi' : n === 1 ? 'domani' : `tra ${n} giorni`; };

/* ============ Calcoli: anno ============ */
function yearBounds() {
  const cur = Number(todayStr().slice(0, 4));
  let min = cur, max = cur;
  for (const x of [...data.expenses, ...data.incomes]) {
    const y = Number(x.date.slice(0, 4));
    if (y < min) min = y;
    if (y > max) max = y;
  }
  return { min, max };
}
function yearReport(year) {
  const today = todayStr();
  const from = `${year}-01-01`, to = `${year}-12-31`;
  const mSpend = Array(12).fill(0), mInc = Array(12).fill(0);
  const weekly = Object.fromEntries(CATS.map((c) => [c.key, 0]));
  for (const e of data.expenses) {
    if (e.date < from || e.date > to) continue;
    weekly[e.cat] += e.amount;
    mSpend[Number(e.date.slice(5, 7)) - 1] += e.amount;
  }
  const rec = [];
  for (const r of data.recurring) {
    if (!r.active) continue;
    const all = charges(r, year);
    const matured = all.filter((c) => c.d <= today);
    const sum = (list) => list.reduce((t, c) => t + c.amount, 0);
    for (const c of matured) mSpend[Number(c.d.slice(5, 7)) - 1] += c.amount;
    rec.push({ r, matured: sum(matured), projected: sum(all) });
  }
  const bySource = new Map();
  for (const i of data.incomes) {
    if (i.date < from || i.date > to) continue;
    bySource.set(i.source, (bySource.get(i.source) || 0) + i.amount);
    mInc[Number(i.date.slice(5, 7)) - 1] += i.amount;
  }
  const weeklyTotal = Object.values(weekly).reduce((t, v) => t + v, 0);
  const recMatured = rec.reduce((t, x) => t + x.matured, 0);
  const recProjected = rec.reduce((t, x) => t + x.projected, 0);
  const spendTotal = weeklyTotal + recMatured;
  const incTotal = [...bySource.values()].reduce((t, v) => t + v, 0);
  return {
    year, weekly, weeklyTotal, rec, recMatured, recProjected, spendTotal, incTotal, net: incTotal - spendTotal,
    bySource: [...bySource.entries()].sort((a, b) => b[1] - a[1]), mSpend, mInc
  };
}

/* ============ Rendering: Settimana e Storico ============ */
let currentView = 'week';

// Righe di spese raggruppate per giorno (Settimana)
function expenseDays(list) {
  const days = new Map();
  list.slice().sort((a, b) => b.date.localeCompare(a.date)).forEach((e) => { if (!days.has(e.date)) days.set(e.date, []); days.get(e.date).push(e); });
  const today = todayStr();
  const name = (d) => (d === today ? 'Oggi' : d === addDays(today, -1) ? 'Ieri' : fromStr(d).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }));
  return [...days].map(([d, items]) => `<div class="day"><div class="day-head"><span>${name(d)}</span><span>${fmtEur(items.reduce((t, e) => t + e.amount, 0))}</span></div>
    <div class="group">${items.map((e) => `<div class="row exp-item" data-id="${esc(e.id)}">
      <button class="main edit" data-id="${esc(e.id)}">${chip(e.cat)}<span class="txt"><span class="note">${e.note ? esc(e.note) : catLabel(e.cat)}</span>${e.note ? `<span class="date">${catLabel(e.cat)}</span>` : ''}</span></button>
      <span class="amt">${fmtEur(e.amount)}</span>
      <button class="del" data-id="${esc(e.id)}" aria-label="Elimina spesa">${icon('trash')}</button>
    </div>`).join('')}</div></div>`).join('');
}

// Un puntino per ogni giorno, lungo l'arco
const dayDots = (n) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return `<circle cx="${(160 + 121 * Math.cos(a)).toFixed(1)}" cy="${(158 - 121 * Math.sin(a)).toFixed(1)}" r="1.7"/>`; }).join('');

function renderWeek() {
  const today = todayStr();
  const ws = weekOf(today), we = weekEnd(ws), next = nextWeek(ws);
  const stats = weekStats(ws);
  const days = diffDays(ws, we) + 1, left = diffDays(today, we) + 1;

  $('week-range').textContent = `${shortDate(ws)} – ${shortDate(we)}`;
  // Arco: quanto resta del budget. La stella segna quanto resta della settimana.
  $('piggy-week').textContent = fmtEur(stats.net);
  $('gauge').classList.toggle('over', stats.net < 0);
  $('gauge-label').textContent = stats.net < 0 ? 'Sforato questa settimana' : 'Puoi spendere ancora';
  $('gauge-fill').style.strokeDashoffset = String(100 - share(stats.net, stats.budget));
  $('gauge-fill').style.opacity = stats.net > 0 ? 1 : 0;
  $('gauge-star').style.transform = `rotate(${(left / days) * 180}deg)`;
  $('g-days').innerHTML = dayDots(days);
  $('total-text').textContent = `Spesi ${fmtEur(stats.spent)} su ${fmtEur(stats.budget)}`;
  const nextBudget = WEEK_CATS.reduce((t, c) => t + baseBudget(c.key, next), 0);
  $('days-left').textContent = stats.net <= 0 ? `${next === mondayOf(next) ? 'Lunedì' : 'Dal ' + shortDate(next)} si riparte da ${fmtEur(nextBudget)}`
    : left === 1 ? 'Ultimo giorno della settimana' : `Circa ${fmtEur(Math.floor(stats.net / left))} al giorno per ${left} giorni`;
  $('cards').innerHTML = stats.cats.map((c) => `<div class="meter${c.remaining < 0 ? ' over' : ''}" data-cat="${c.key}">
      <div class="meter-top">${icon(c.key)}<span>${c.label}</span></div>
      <div class="remaining">${fmtEur(c.remaining)}</div>
      <div class="bar" role="progressbar" aria-label="${c.label}: resta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(share(c.remaining, c.budget))}"><div style="width:${share(c.remaining, c.budget)}%"></div></div>
      <div class="detail">${fmtEur(c.spent)} su ${fmtEur(c.budget)}</div>
    </div>`).join('');

  const bal = piggyBalance();
  $('piggy-balance').textContent = fmtEur(bal);
  $('piggy-balance').className = 'strip-num' + (bal < 0 ? ' neg' : '');
  $('week-align-notice').hidden = !data.piggy.needsAlign;
  renderFunds();

  const inWeek = data.expenses.filter((e) => e.date >= ws && e.date <= we);
  $('expense-list').innerHTML = inWeek.length ? expenseDays(inWeek) : '<div class="empty">Nessuna spesa questa settimana.<br>Tocca + per aggiungerne una.</div>';
  renderHistory(ws);
}

// Fondi che si accumulano (tre riquadri) e tetti dell'anno (barre)
function renderFunds() {
  const stats = FUND_CATS.map((c) => ({ c, f: fundStats(c.key) }));
  $('fund-start').textContent = stats[0].f.started ? '' : `dal ${shortDate(stats[0].f.start)}`;
  $('fund-list').innerHTML = stats.map(({ c, f }) => {
    const v = f.started ? f.available : 0;
    return `<div class="tile${v < 0 ? ' over' : ''}" data-fund="${c.key}">${chip(c.key)}
      <div class="tile-name">${c.short || c.label}</div>
      <div class="tile-num">${fmtEur(v)}</div>
      <div class="tile-sub">+${fmtEur(f.quota)} a sett.</div></div>`;
  }).join('');
  $('year-fund-list').innerHTML = YEAR_CATS.map((c) => {
    const f = yearFundStats(c.key);
    const started = f.started, left = started ? f.remaining : f.budget;
    const detail = !started ? `Da gennaio ${f.year}` : `Spesi ${fmtEur(f.spent)} su ${fmtEur(f.budget)}`;
    const plan = started && f.planned ? `<div class="cap-plan"><i class="sw sw-plan"></i><span>${fmtEur(f.planned)} per ${esc(f.names.join(' e '))}. ${f.free < 0 ? 'Mancano ' + fmtEur(-f.free) : 'Liberi ' + fmtEur(f.free)}</span></div>` : '';
    return `<div class="cap${left < 0 ? ' over' : ''}" data-fund="${c.key}">${chip(c.key)}<div class="cap-body">
      <div class="cap-top"><span class="note">${c.label}</span><span class="amt">${fmtEur(left)}</span></div>
      <div class="cap-bar" aria-hidden="true">${started ? `<i class="used" style="width:${share(f.spent, f.budget)}%"></i><i class="plan" style="width:${share(Math.min(f.planned, Math.max(0, f.remaining)), f.budget)}%"></i>` : ''}</div>
      <div class="date">${detail}</div>${plan}</div></div>`;
  }).join('');
}

function renderHistory(currentWs) {
  const first = firstWeek();
  const weeks = [];
  if (first) for (let w = first; w < currentWs; w = nextWeek(w)) weeks.push(w);
  weeks.reverse();
  $('history-chart').innerHTML = weeks.length > 1 ? historyChart(weeks.slice(0, 12).reverse()) : '';
  $('history-list').innerHTML = weeks.length ? weeks.map((w) => {
    const st = weekStats(w);
    const ok = st.cats.every((c) => c.remaining >= 0);
    const exps = data.expenses.filter((e) => e.date >= w && e.date <= weekEnd(w)).sort((a, b) => a.date.localeCompare(b.date));
    const fromFunds = CATS.filter((c) => c.type !== 'week').map((c) => ({ ...c, spent: spentIn(c.key, w) })).filter((c) => c.spent);
    return `<details class="hist-week"><summary>
      <div class="hist-top"><span>${shortDate(w)} – ${shortDate(weekEnd(w))}</span><span class="badge ${ok ? 'ok' : 'ko'}">${ok ? 'Rispettato' : 'Sforato'}</span></div>
      ${st.cats.map((c) => `<div class="hist-cat${c.remaining < 0 ? ' over' : ''}">${icon(c.key)}<span class="hist-name">${c.label}</span><span class="bar"><i style="width:${share(c.spent, c.budget)}%"></i></span><span class="hist-num">${fmtEur(c.spent)}</span></div>`).join('')}
      ${fromFunds.map((c) => `<div class="hist-cat">${icon(c.key)}<span class="hist-name">${c.label}</span><span class="hist-num">${fmtEur(c.spent)}</span></div>`).join('')}
      </summary>
      ${exps.length ? `<div class="hist-exp">${exps.map((e) => `<div><span>${shortDate(e.date)} · ${e.note ? esc(e.note) : catLabel(e.cat)}</span><span>${fmtEur(e.amount)}</span></div>`).join('')}</div>` : '<div class="hist-exp">Nessuna spesa.</div>'}
    </details>`;
  }).join('') : '<div class="empty">Ancora nessuna settimana conclusa.</div>';
}
// Ultime settimane: spesa per macchina e quotidiano, con la linea del limite.
// Una settimana molto fuori scala viene tagliata (barra interrotta e cifra scritta sopra), così le altre restano leggibili.
function historyChart(weeks) {
  const W = 340, H = 150, L = 4, R = 4, T = 18, B = 20, ph = H - T - B, gw = (W - L - R) / weeks.length, bw = Math.min(18, gw - 6);
  const st = weeks.map((w) => weekStats(w));
  const limit = st[st.length - 1].budget;
  const cap = limit > 0 ? limit * 4 : Infinity;
  const max = Math.max(1, ...st.map((x) => Math.min(cap, Math.max(x.spent, x.budget)))), y = (v) => T + ph - (Math.min(v, max) / max) * ph;
  const bars = st.map((x, i) => {
    const cx = L + i * gw + gw / 2, top = y(x.spent), h = T + ph - top, cut = x.spent > max;
    return `<g><title>${shortDate(weeks[i])}: ${fmtEur(x.spent)} su ${fmtEur(x.budget)}</title>${h > 0 ? `<path class="${x.spent > x.budget ? 'hc-over' : 'hc-bar'}" d="${barPath(cx - bw / 2, top, bw, h)}"/>` : ''}
      ${cut ? `<path class="hc-cut" d="M${cx - bw / 2 - 2},${top + 15}l${bw + 4},-6"/><text class="hc-tag" x="${cx}" y="${top - 5}" text-anchor="middle">${numFmt.format(Math.round(x.spent / 100))} €</text>` : ''}
      ${i % 2 === (weeks.length - 1) % 2 ? `<text class="ch-month" x="${cx}" y="${H - 5}" text-anchor="middle">${shortDate(weeks[i])}</text>` : ''}</g>`;
  }).join('');
  return `<div class="card chart-card"><div class="chart-head stack"><h3>Macchina e quotidiano, a settimana</h3><div class="legend"><span><i class="sw sw-week"></i>Nel limite</span><span><i class="sw sw-over"></i>Oltre</span><span><i class="sw sw-limit"></i>Limite ${fmtEur(limit)}</span></div></div>
    <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spesa delle ultime ${weeks.length} settimane per macchina e quotidiano, limite ${fmtEur(limit)}">
    <line class="ch-grid" x1="${L}" x2="${W - R}" y1="${T + ph}" y2="${T + ph}"/>${bars}
    <line class="hc-limit" x1="${L}" x2="${W - R}" y1="${y(limit)}" y2="${y(limit)}"/></svg></div>`;
}

/* ============ Rendering: Salvadanaio ============ */
let pgLimit = 30;
// Andamento del saldo dall'ultimo allineamento: prima di allora i movimenti erano incompleti
function balanceChart() {
  const from = data.piggy.alignedAt, today = todayStr();
  if (!from || diffDays(from, today) < 7) return '';
  const delta = new Map();
  let bal = 0;
  const add = (d, v) => { if (d <= from) bal += v; else if (d <= today) delta.set(d, (delta.get(d) || 0) + v); };
  data.piggy.movements.forEach((m) => add(m.date, m.amount));
  data.expenses.forEach((e) => add(e.date, -e.amount));
  const pts = [[0, bal]];
  for (let d = addDays(from, 1), i = 1; d <= today; d = addDays(d, 1), i++) { bal += delta.get(d) || 0; pts.push([i, bal]); }
  const W = 320, H = 92, n = pts.length - 1, vals = pts.map((p) => p[1]);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = Math.max(hi - lo, 100);
  const X = (i) => 4 + (i / n) * (W - 12), Y = (v) => 10 + (1 - (v - lo) / span) * (H - 24);
  let d = `M${X(0).toFixed(1)},${Y(pts[0][1]).toFixed(1)}`;
  pts.slice(1).forEach(([i, v]) => { d += `H${X(i).toFixed(1)}V${Y(v).toFixed(1)}`; });
  const last = pts[n];
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="Saldo dal ${fullDate(from)} a oggi: da ${fmtEur(pts[0][1])} a ${fmtEur(last[1])}, minimo ${fmtEur(lo)}, massimo ${fmtEur(hi)}">
    <path class="trend-area" d="${d}V${H}H${X(0)}Z"/><path class="trend-line" d="${d}"/><circle class="trend-dot" cx="${X(n)}" cy="${Y(last[1])}" r="4.5"/></svg>
    <div class="trend-legend"><span>${shortDate(from)}<b>${fmtEur(pts[0][1])}</b></span><span>minimo<b>${fmtEur(lo)}</b></span><span>oggi<b>${fmtEur(last[1])}</b></span></div>`;
}
function renderPiggy() {
  const bal = piggyBalance();
  $('pg-balance').textContent = fmtEur(bal);
  $('pg-balance').className = 'night-num' + (bal < 0 ? ' neg' : '');
  $('pg-chart').innerHTML = balanceChart();

  const p = data.piggy;
  $('pg-info').textContent = 'È il totale reale: ogni spesa si toglie subito. Budget, fondi e tetti sono solo limiti e ne fanno parte. Le Ricorrenti non lo toccano: se ne occupa l’allineamento.';
  $('pg-aligned').textContent = p.alignedAt ? `Allineato il ${fullDate(p.alignedAt)}` : 'Mai allineato al saldo reale';
  $('pg-align-notice').hidden = !p.needsAlign;

  const order = new Map(p.movements.map((m, i) => [m.id, i]));
  const list = p.movements.slice().sort((a, b) => b.date.localeCompare(a.date) || order.get(b.id) - order.get(a.id));
  const shown = list.slice(0, pgLimit);
  $('pg-list').innerHTML = list.length ? `<div class="group">${shown.map((m) => {
    const kind = m.kind === 'manual' ? (m.amount > 0 ? 'Versamento' : 'Prelievo') : MOVE_LABELS[m.kind];
    return `<div class="row mv-item">${plainChip(m.kind === 'align' ? 'equal' : m.amount > 0 ? 'up' : 'down', m.kind === 'align' ? '' : m.amount > 0 ? 'in' : 'out')}
      <div class="main"><div class="note">${esc((m.kind === 'income' ? m.reason.replace(/^Guadagno: /, '') : m.reason) || kind)}</div><div class="date">${fullDate(m.date)} · ${kind}</div></div>
      <span class="amt ${m.amount < 0 ? 'neg' : 'pos'}">${fmtSigned(m.amount)}</span>
      ${m.kind === 'manual' || m.kind === 'align' ? `<button class="del" data-mv="${esc(m.id)}" aria-label="Elimina movimento">${icon('trash')}</button>` : ''}
    </div>`;
  }).join('')}</div>${list.length > shown.length ? '<button id="pg-more" class="btn block gap-top">Mostra altri movimenti</button>' : ''}`
    : '<div class="empty">Ancora nessun movimento.</div>';
}

/* ============ Rendering: Ricorrenti ============ */
function renderRecurring() {
  const today = todayStr();
  const active = data.recurring.filter((r) => r.active);
  const yearly = active.reduce((t, r) => t + yearlyCents(r), 0);
  let next = null;
  for (const r of active) {
    const d = nextDue(r, today);
    if (!next || d < next.d) next = { r, d };
  }
  $('rec-summary').innerHTML = `<div class="night small">
    <div class="night-label">Costo fisso${active.length < data.recurring.length ? ` · ${active.length} voci attive` : ''}</div>
    <div class="night-num"><span id="rec-total-month">${fmtEur(monthlyEq(yearly))}</span><small>al mese</small></div>
    <div class="night-sub"><span id="rec-total-week">${fmtEur(weeklyEq(yearly))}</span> a settimana · <span id="rec-total-year">${fmtEur(yearly)}</span> all’anno</div>
    ${next ? `<div class="night-next"><span>Prossima</span><b>${esc(next.r.name)}, ${shortDate(next.d)}</b><span>${dueText(next.d, today)}</span></div>` : ''}
  </div>`;

  const items = data.recurring.map((r) => ({ r, d: nextDue(r, today) }))
    .sort((a, b) => (b.r.active - a.r.active) || a.d.localeCompare(b.d));
  $('rec-list').innerHTML = items.length ? items.map(({ r, d }) => {
    return `<div class="card rec-card${r.active ? '' : ' off'}" data-id="${esc(r.id)}">
      <button class="rec-main" data-id="${esc(r.id)}">
        ${r.fund ? chip(r.fund) : plainChip('loop')}
        <span class="txt"><span class="rec-name">${esc(r.name)}</span>
        <span class="rec-amt">${fmtEur(r.amount)} <small>${FREQS[r.freq].per}</small></span>
        <span class="detail">${r.active ? `${fullDate(d)} · ${dueText(d, today)}` : 'Disattivata: non conta nei totali'}</span>
        ${r.toConfirm ? '<span class="tag">Data da confermare</span>' : ''}
        ${r.fund ? `<span class="rec-hint">Scala da sola dal tetto di ${catLabel(r.fund)}: non inserirla anche come spesa.</span>` : ''}</span>
      </button>
      <label class="switch rec-switch"><input type="checkbox" data-id="${esc(r.id)}" aria-label="Attiva ${esc(r.name)}"${r.active ? ' checked' : ''}><span class="slider"></span></label>
    </div>`;
  }).join('') : '<div class="empty">Nessuna spesa ricorrente.<br>Tocca + per aggiungerne una.</div>';
}

/* ============ Rendering: Anno ============ */
let yearSel = null;
const kv = (label, value, cls = '') => `<div class="row kv ${cls}"><span>${label}</span><span class="v">${value}</span></div>`;

function niceMax(cents) {
  const v = Math.max(cents / 100, 1);
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const m = v / p;
  const n = [1, 2, 3, 4, 5, 6, 8, 10].find((s) => m <= s + 1e-9);
  return n * p;
}
function barPath(x, y, w, h) { // angoli superiori arrotondati (4px), base dritta
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}
function chartHtml(rp) {
  const W = 340, H = 190, L = 46, R = 4, T = 10, B = 22;
  const pw = W - L - R, ph = H - T - B, gw = pw / 12, bw = 9, gap = 2;
  const maxV = niceMax(Math.max(...rp.mSpend, ...rp.mInc)) * 100;
  const yOf = (v) => T + ph - (v / maxV) * ph;
  let svg = '';
  for (const f of [0, 0.5, 1]) {
    const y = yOf(maxV * f);
    svg += `<line class="ch-grid" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/><text class="ch-tick" x="${L - 6}" y="${y + 3.5}" text-anchor="end">${numFmt.format(maxV * f / 100)} €</text>`;
  }
  for (let m = 0; m < 12; m++) {
    const gx = L + m * gw, cx = gx + gw / 2;
    const hs = (rp.mSpend[m] / maxV) * ph, hi = (rp.mInc[m] / maxV) * ph;
    const label = `${MONTHS_LONG[m]}: spese ${fmtEur(rp.mSpend[m])}, guadagni ${fmtEur(rp.mInc[m])}`;
    svg += `<g class="ch-g" data-m="${m}" tabindex="0" role="img" aria-label="${label}">
      <rect class="ch-bg" x="${gx + 1}" y="${T}" width="${gw - 2}" height="${ph}" rx="4"/>
      ${hs > 0 ? `<path class="ch-spend" d="${barPath(cx - bw - gap / 2, yOf(rp.mSpend[m]), bw, hs)}"/>` : ''}
      ${hi > 0 ? `<path class="ch-inc" d="${barPath(cx + gap / 2, yOf(rp.mInc[m]), bw, hi)}"/>` : ''}
      <text class="ch-month" x="${cx}" y="${H - 6}" text-anchor="middle">${MONTHS_SHORT[m]}</text>
    </g>`;
  }
  const rows = MONTHS_LONG.map((n, m) => `<tr><td>${n}</td><td>${fmtEur(rp.mSpend[m])}</td><td>${fmtEur(rp.mInc[m])}</td></tr>`).join('');
  return `<div class="card chart-card">
    <div class="chart-head"><h3>Mese per mese</h3>
      <div class="legend"><span><i class="sw sw-spend"></i>Spese</span><span><i class="sw sw-inc"></i>Guadagni</span></div></div>
    <svg id="chart" class="chart" viewBox="0 0 ${W} ${H}" role="group" aria-label="Spese e guadagni mese per mese nel ${rp.year}">${svg}</svg>
    <div id="ch-readout" class="ch-readout" aria-live="polite">Tocca un mese per vedere i valori.</div>
    <details class="ch-table"><summary>Mostra tabella</summary>
      <table><thead><tr><th>Mese</th><th>Spese</th><th>Guadagni</th></tr></thead><tbody>${rows}</tbody></table></details>
  </div>`;
}

function renderYear() {
  const { min, max } = yearBounds();
  if (yearSel === null) yearSel = Number(todayStr().slice(0, 4));
  yearSel = Math.min(max, Math.max(min, yearSel));
  $('year-label').textContent = String(yearSel);
  $('year-prev').disabled = yearSel <= min;
  $('year-next').disabled = yearSel >= max;
  const rp = yearReport(yearSel);
  const netCls = rp.net > 0 ? 'pos' : rp.net < 0 ? 'neg' : '';
  const incomes = data.incomes.filter((i) => i.date >= `${yearSel}-01-01` && i.date <= `${yearSel}-12-31`)
    .sort((a, b) => b.date.localeCompare(a.date));

  const top = Math.max(1, ...CATS.map((c) => rp.weekly[c.key]), ...rp.rec.map((x) => x.matured));
  const line = (ico, label, v) => `<div class="spend-row">${ico}<div class="spend-body"><div class="spend-top"><span>${label}</span><span class="v">${fmtEur(v)}</span></div><div class="bar"><i style="width:${share(v, top)}%"></i></div></div></div>`;

  $('year-body').innerHTML = `
    <div class="night small">
      <div class="night-label">Netto ${yearSel}</div>
      <div id="y-net" class="night-num ${netCls}">${fmtSigned(rp.net)}</div>
      <div class="night-split"><span>Guadagni<b>${fmtEur(rp.incTotal)}</b></span><span>Spese<b id="y-spend">${fmtEur(rp.spendTotal)}</b></span></div>
    </div>

    ${chartHtml(rp)}

    <h2 class="section-title">Spese inserite <span id="y-weekly">${fmtEur(rp.weeklyTotal)}</span></h2>
    <div class="group pad">
      ${CATS.filter((c) => c.type === 'week' || rp.weekly[c.key]).map((c) => `<div class="t-${c.type}">${line(chip(c.key), c.label, rp.weekly[c.key])}</div>`).join('')}
    </div>
    <h2 class="section-title">Ricorrenti maturate <span id="y-rec">${fmtEur(rp.recMatured)}</span></h2>
    <div class="group pad">
      ${rp.rec.length ? rp.rec.map((x) => line(x.r.fund ? chip(x.r.fund) : plainChip('loop'), esc(x.r.name), x.matured)).join('') : '<div class="empty">Nessuna voce attiva</div>'}
    </div>

    <h2 class="section-title">Guadagni</h2>
    <div class="group">
      ${rp.bySource.length ? rp.bySource.map(([s, v]) => kv(esc(s), fmtEur(v), 'sub')).join('') + kv('Totale guadagni', `<span id="y-inc">${fmtEur(rp.incTotal)}</span>`, 'strong total')
        : kv('Nessun guadagno nel ' + yearSel, '', 'sub')}
    </div>

    <h2 class="section-title">Proiezione ricorrenti a fine anno</h2>
    <div class="group">
      ${rp.rec.map((x) => kv(esc(x.r.name), fmtEur(x.projected), 'sub')).join('')}
      ${kv('Costo totale ricorrenti nel ' + yearSel, `<span id="y-proj">${fmtEur(rp.recProjected)}</span>`, 'strong total')}
    </div>
    <p class="footnote">${rp.recProjected > rp.recMatured ? `Finora maturati ${fmtEur(rp.recMatured)}: da qui a fine anno ne mancano ${fmtEur(rp.recProjected - rp.recMatured)}.` : 'Tutte le scadenze dell’anno sono già maturate.'}</p>

    <h2 class="section-title">Guadagni registrati</h2>
    ${incomes.length ? `<div class="group">${incomes.map((i) => `<div class="row exp-item">
      <button class="main edit-income" data-id="${esc(i.id)}">${plainChip('up', 'in')}<span class="txt">
        <span class="note">${esc(i.source)}${i.note ? ' · ' + esc(i.note) : ''}</span>
        <span class="date">${longDate(i.date)}${i.toPiggy ? ' · nel salvadanaio' : ''}</span></span></button>
      <span class="amt">${fmtEur(i.amount)}</span>
      <button class="del del-income" data-id="${esc(i.id)}" aria-label="Elimina guadagno">${icon('trash')}</button>
    </div>`).join('')}</div>` : '<div class="empty">Nessun guadagno registrato.</div>'}
    <button id="year-add-income" class="btn block gap-top">Aggiungi guadagno</button>`;
}

// Settimana e anno da cui valgono le modifiche delle impostazioni
const settingsWeek = () => { const w = weekOf(todayStr()); return w > data.settings.fundStart ? w : data.settings.fundStart; };
const settingsYear = () => Math.max(Number(todayStr().slice(0, 4)), data.settings.yearly[0].from);
function renderSettings() {
  const week = settingsWeek();
  WEEKLY_KEYS.forEach((k) => { $('set-' + k).value = centsToInput(baseBudget(k, WEEK_CATS.some((c) => c.key === k) ? weekOf(todayStr()) : week)); });
  const y = data.settings.yearly.reduce((cur, x) => (x.from <= settingsYear() ? x : cur), data.settings.yearly[0]);
  YEAR_CATS.forEach((c) => { $('set-' + c.key).value = centsToInput(y[c.key]); });
  // Cambi già programmati: si vedono qui, così non sono una sorpresa
  const changes = [];
  data.settings.budgets.forEach((b, i, arr) => {
    if (i === 0 || b.from <= week) return;
    WEEKLY_KEYS.forEach((k) => { if (b[k] !== arr[i - 1][k]) changes.push(`dal ${fullDate(b.from)} ${catLabel(k)} passa a ${fmtEur(b[k])}`); });
  });
  $('set-changes').textContent = changes.length ? `Già programmato: ${changes.join('; ')}.` : '';
  $('set-changes').hidden = !changes.length;
  const has = { v1: safeGet(BACKUP_V1_KEY) !== null, v2: safeGet(BACKUP_V2_KEY) !== null, v3: safeGet(BACKUP_V3_KEY) !== null, v4: safeGet(BACKUP_V4_KEY) !== null, last: safeGet(BACKUP_LAST_KEY) !== null, bad: safeGet(CORRUPT_KEY) !== null };
  $('btn-export-v1').hidden = !has.v1;
  $('btn-export-v2').hidden = !has.v2;
  $('btn-export-v3').hidden = !has.v3;
  $('btn-export-v4').hidden = !has.v4;
  $('btn-export-last').hidden = !has.last;
  $('btn-export-bad').hidden = !has.bad;
  $('safety-wrap').hidden = !(has.v1 || has.v2 || has.v3 || has.v4 || has.last || has.bad);
}

function renderAll() {
  renderWeek(); renderPiggy(); renderRecurring(); renderYear();
  if (currentView === 'settings') renderSettings();
}

/* ============ Navigazione ============ */
const TAB_OF = { history: 'week', settings: 'week' };
function showView(name) {
  currentView = name;
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + name));
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === (TAB_OF[name] || name)));
  if (name === 'settings') renderSettings();
  window.scrollTo(0, 0);
}
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => showView(t.dataset.view)));
document.addEventListener('click', (ev) => {
  const g = ev.target.closest('[data-goto]');
  if (g) showView(g.dataset.goto);
});

/* ============ Toast e conferma ============ */
let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function confirmDialog({ title, message, okLabel = 'OK', destructive = false }) {
  return new Promise((resolve) => {
    $('dialog-title').textContent = title;
    $('dialog-msg').textContent = message;
    const ok = $('dialog-ok');
    ok.textContent = okLabel;
    ok.classList.toggle('destructive', destructive);
    $('dialog-wrap').hidden = false;
    const done = (v) => {
      $('dialog-wrap').hidden = true;
      ok.onclick = $('dialog-cancel').onclick = null;
      resolve(v);
    };
    ok.onclick = () => done(true);
    $('dialog-cancel').onclick = () => done(false);
  });
}

/* ============ Fogli (sheet) ============ */
const SHEETS = ['sheet-expense', 'sheet-income', 'sheet-move', 'sheet-align', 'sheet-rec'];
let openSheetId = null;
let editingId = null, editingIncomeId = null, editingRecId = null;

function openSheetEl(id, focusId) {
  closeSheet();
  $('backdrop').hidden = false;
  $(id).classList.add('open');
  $(id).setAttribute('aria-hidden', 'false');
  openSheetId = id;
  if (focusId) $(focusId).focus();
}
function closeSheet() {
  SHEETS.forEach((id) => { $(id).classList.remove('open'); $(id).setAttribute('aria-hidden', 'true'); });
  $('backdrop').hidden = true;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  openSheetId = null;
  editingId = editingIncomeId = editingRecId = null;
}
const anySheetOpen = () => openSheetId !== null;
const showError = (id, msg, focusId) => { const el = $(id); el.textContent = msg; el.hidden = false; if (focusId) $(focusId).focus(); };

$('backdrop').addEventListener('click', closeSheet);
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeSheet));
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && anySheetOpen() && $('dialog-wrap').hidden) closeSheet(); });

// Segmented controls
let formCat = 'macchina', moveKind = 'deposit', recFreq = 'monthly';
const setSeg = (container, attr, value) => container.querySelectorAll('.seg').forEach((s) => s.classList.toggle('active', s.dataset[attr] === value));
function setFormCat(cat) { formCat = cat; setSeg($('cat-grid'), 'cat', cat); updateCatHint(); }
function setMoveKind(k) { moveKind = k; setSeg($('move-form'), 'kind', k); }
function setRecFreq(f) { recFreq = f; setSeg($('rec-form'), 'freq', f); }
$('cat-grid').innerHTML = CATS.map((c) => `<button type="button" data-cat="${c.key}" class="seg t-${c.type}">${icon(c.key)}<span>${c.short || c.label}</span></button>`).join('');
$('cat-grid').querySelectorAll('.seg').forEach((s) => s.addEventListener('click', () => setFormCat(s.dataset.cat)));
// Sotto le voci: quanto resta in quella scelta e quanto resterebbe dopo la spesa
function updateCatHint() {
  const c = CATS.find((x) => x.key === formCat);
  let left = null;
  if (c.type === 'week') left = weekStats(weekOf(todayStr())).cats.find((x) => x.key === formCat).remaining;
  else if (c.type === 'fund') { const f = fundStats(formCat); if (f.started) left = f.available; }
  else { const f = yearFundStats(formCat); if (f.started) left = f.remaining; }
  const cents = parseAmount($('f-amount').value);
  $('cat-hint').hidden = !!editingId;
  $('cat-hint').innerHTML = left === null ? `${c.label}: si parte ${c.type === 'fund' ? 'il ' + shortDate(data.settings.fundStart) : 'da gennaio ' + data.settings.yearly[0].from}`
    : cents === null ? `${c.label}: ${left < 0 ? 'sotto di' : 'restano'} <b>${fmtEur(Math.abs(left))}</b>`
      : `${c.label}: dopo questa spesa <b class="${left - cents < 0 ? 'neg' : ''}">${fmtEur(left - cents)}</b>`;
}
$('f-amount').addEventListener('input', updateCatHint);
$('move-form').querySelectorAll('.seg').forEach((s) => s.addEventListener('click', () => setMoveKind(s.dataset.kind)));
$('rec-form').querySelectorAll('.seg').forEach((s) => s.addEventListener('click', () => setRecFreq(s.dataset.freq)));

/* ---- Spese ---- */
function openExpenseSheet(id) {
  editingId = null;
  const e = id ? data.expenses.find((x) => x.id === id) : null;
  $('sheet-title').textContent = e ? 'Modifica spesa' : 'Nuova spesa';
  $('f-amount').value = e ? centsToInput(e.amount) : '';
  $('f-note').value = e ? e.note : '';
  $('f-date').value = e ? e.date : todayStr();
  const last = safeGet(LAST_CAT_KEY) || 'macchina';
  setFormCat(e ? e.cat : (CATS.some((c) => c.key === last) ? last : 'macchina'));
  $('f-delete').hidden = !e;
  $('f-error').hidden = true;
  $('expense-swap').hidden = !!e;
  openSheetEl('sheet-expense', 'f-amount');
  editingId = e ? e.id : null;
  updateCatHint();
}

function submitExpense() {
  const cents = parseAmount($('f-amount').value);
  const date = $('f-date').value;
  if (cents === null) return showError('f-error', 'Inserisci un importo valido (es. 12,50).', 'f-amount');
  if (!isDateStr(date)) return showError('f-error', 'Inserisci una data valida.');
  const note = $('f-note').value.trim().slice(0, 80);
  if (editingId) {
    const e = data.expenses.find((x) => x.id === editingId);
    Object.assign(e, { amount: cents, cat: formCat, note, date });
  } else {
    data.expenses.push({ id: uid(), cat: formCat, amount: cents, note, date });
  }
  safeSet(LAST_CAT_KEY, formCat);
  save();
  const inCurrent = weekOf(date) === weekOf(todayStr());
  closeSheet();
  renderAll();
  toast(inCurrent ? 'Spesa salvata' : 'Spesa salvata (non è nella settimana corrente)');
}

async function deleteExpense(id) {
  const e = data.expenses.find((x) => x.id === id);
  if (!e) return;
  const ok = await confirmDialog({ title: 'Eliminare la spesa?', message: `${fmtEur(e.amount)}${e.note ? ' · ' + e.note : ''}`, okLabel: 'Elimina', destructive: true });
  if (!ok) return;
  data.expenses = data.expenses.filter((x) => x.id !== id);
  save();
  if (anySheetOpen()) closeSheet();
  renderAll();
  toast('Spesa eliminata');
}

// Il + apre subito la spesa; in cima al foglio si passa al guadagno
$('fab').addEventListener('click', () => openExpenseSheet());
document.querySelectorAll('[data-swap]').forEach((b) => b.addEventListener('click', () => {
  if (b.classList.contains('active')) return;
  if (b.dataset.swap === 'income') openIncomeSheet(); else openExpenseSheet();
}));
$('sheet-save').addEventListener('click', submitExpense);
$('expense-form').addEventListener('submit', (ev) => { ev.preventDefault(); submitExpense(); });
$('f-delete').addEventListener('click', () => editingId && deleteExpense(editingId));
$('expense-list').addEventListener('click', (ev) => {
  const del = ev.target.closest('.del');
  if (del) return deleteExpense(del.dataset.id);
  const edit = ev.target.closest('.edit');
  if (edit) openExpenseSheet(edit.dataset.id);
});

/* ---- Guadagni ---- */
function fillSources(selected) {
  const sel = $('i-source');
  sel.innerHTML = data.sources.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('') + '<option value="__new__">＋ Nuova fonte…</option>';
  sel.value = data.sources.includes(selected) ? selected : data.sources[0];
  $('i-newsource-row').hidden = sel.value !== '__new__';
}
$('i-source').addEventListener('change', () => {
  const isNew = $('i-source').value === '__new__';
  $('i-newsource-row').hidden = !isNew;
  if (isNew) $('i-newsource').focus();
});

function openIncomeSheet(id) {
  editingIncomeId = null;
  const i = id ? data.incomes.find((x) => x.id === id) : null;
  $('income-title').textContent = i ? 'Modifica guadagno' : 'Nuovo guadagno';
  $('i-amount').value = i ? centsToInput(i.amount) : '';
  fillSources(i ? i.source : (safeGet(LAST_SOURCE_KEY) || data.sources[0]));
  $('i-newsource').value = '';
  $('i-date').value = i ? i.date : todayStr();
  $('i-note').value = i ? i.note : '';
  $('i-piggy').checked = i ? i.toPiggy : true;
  $('i-delete').hidden = !i;
  $('income-swap').hidden = !!i;
  $('i-error').hidden = true;
  openSheetEl('sheet-income', 'i-amount');
  editingIncomeId = i ? i.id : null;
}

// Mantiene allineato il versamento nel salvadanaio collegato a un guadagno
function syncIncomeMove(inc) {
  const mv = data.piggy.movements;
  const idx = mv.findIndex((m) => m.incomeId === inc.id);
  if (inc.toPiggy) {
    const entry = { id: idx >= 0 ? mv[idx].id : uid(), kind: 'income', incomeId: inc.id, date: inc.date, amount: inc.amount, reason: `Guadagno: ${inc.source}${inc.note ? ' · ' + inc.note : ''}`.slice(0, 120) };
    if (idx >= 0) mv[idx] = entry; else mv.push(entry);
  } else if (idx >= 0) {
    mv.splice(idx, 1);
  }
}

function submitIncome() {
  const cents = parseAmount($('i-amount').value);
  const date = $('i-date').value;
  if (cents === null) return showError('i-error', 'Inserisci un importo valido (es. 45,00).', 'i-amount');
  if (!isDateStr(date)) return showError('i-error', 'Inserisci una data valida.');
  let source = $('i-source').value;
  if (source === '__new__') {
    source = $('i-newsource').value.trim().slice(0, 30);
    if (!source) return showError('i-error', 'Scrivi il nome della nuova fonte.', 'i-newsource');
    const existing = data.sources.find((s) => s.toLowerCase() === source.toLowerCase());
    if (existing) source = existing; else data.sources.push(source);
  }
  const fields = { amount: cents, source, date, note: $('i-note').value.trim().slice(0, 80), toPiggy: $('i-piggy').checked };
  let inc;
  if (editingIncomeId) { inc = data.incomes.find((x) => x.id === editingIncomeId); Object.assign(inc, fields); }
  else { inc = { id: uid(), ...fields }; data.incomes.push(inc); }
  syncIncomeMove(inc);
  safeSet(LAST_SOURCE_KEY, source);
  save();
  closeSheet();
  renderAll();
  toast(inc.toPiggy ? 'Guadagno salvato e versato nel salvadanaio' : 'Guadagno salvato (lo trovi in Anno)');
}

async function deleteIncome(id) {
  const i = data.incomes.find((x) => x.id === id);
  if (!i) return;
  const ok = await confirmDialog({
    title: 'Eliminare il guadagno?',
    message: `${fmtEur(i.amount)} · ${i.source}${i.toPiggy ? '. Verrà tolto anche il versamento nel salvadanaio.' : ''}`,
    okLabel: 'Elimina', destructive: true
  });
  if (!ok) return;
  data.incomes = data.incomes.filter((x) => x.id !== id);
  data.piggy.movements = data.piggy.movements.filter((m) => m.incomeId !== id);
  save();
  if (anySheetOpen()) closeSheet();
  renderAll();
  toast('Guadagno eliminato');
}

$('income-save').addEventListener('click', submitIncome);
$('income-form').addEventListener('submit', (ev) => { ev.preventDefault(); submitIncome(); });
$('i-delete').addEventListener('click', () => editingIncomeId && deleteIncome(editingIncomeId));
$('year-body').addEventListener('click', (ev) => {
  const del = ev.target.closest('.del-income');
  if (del) return deleteIncome(del.dataset.id);
  const edit = ev.target.closest('.edit-income');
  if (edit) return openIncomeSheet(edit.dataset.id);
  if (ev.target.closest('#year-add-income')) return openIncomeSheet();
  const g = ev.target.closest('.ch-g');
  if (g) selectMonth(g);
});

/* ---- Grafico: lettura dei valori per mese ---- */
function selectMonth(g) {
  document.querySelectorAll('.ch-g.sel').forEach((x) => x.classList.remove('sel'));
  g.classList.add('sel');
  $('ch-readout').textContent = g.getAttribute('aria-label');
}
$('year-body').addEventListener('pointerover', (ev) => { const g = ev.target.closest('.ch-g'); if (g && ev.pointerType === 'mouse') selectMonth(g); });
$('year-body').addEventListener('focusin', (ev) => { const g = ev.target.closest && ev.target.closest('.ch-g'); if (g) selectMonth(g); });
$('year-prev').addEventListener('click', () => { yearSel -= 1; renderYear(); });
$('year-next').addEventListener('click', () => { yearSel += 1; renderYear(); });

/* ---- Movimenti del salvadanaio ---- */
function openMoveSheet(kind) {
  setMoveKind(kind);
  $('move-title').textContent = 'Salvadanaio';
  $('m-amount').value = '';
  $('m-note').value = '';
  $('m-date').value = todayStr();
  $('m-error').hidden = true;
  openSheetEl('sheet-move', 'm-amount');
}
async function submitMove() {
  const cents = parseAmount($('m-amount').value);
  const date = $('m-date').value;
  if (cents === null) return showError('m-error', 'Inserisci un importo valido (es. 10,00).', 'm-amount');
  if (!isDateStr(date)) return showError('m-error', 'Inserisci una data valida.');
  const withdraw = moveKind === 'withdraw';
  if (withdraw && cents > piggyBalance()) {
    const ok = await confirmDialog({ title: 'Saldo insufficiente', message: `Il saldo è ${fmtEur(piggyBalance())}: dopo il prelievo diventerà ${fmtEur(piggyBalance() - cents)}. Continuare?`, okLabel: 'Preleva', destructive: true });
    if (!ok) return;
  }
  const note = $('m-note').value.trim().slice(0, 80);
  data.piggy.movements.push({ id: uid(), kind: 'manual', date, amount: withdraw ? -cents : cents, reason: note || (withdraw ? 'Prelievo manuale' : 'Versamento manuale') });
  save();
  closeSheet();
  renderAll();
  toast(withdraw ? 'Prelievo registrato' : 'Versamento registrato');
}
async function deleteMove(id) {
  const m = data.piggy.movements.find((x) => x.id === id && (x.kind === 'manual' || x.kind === 'align'));
  if (!m) return;
  const ok = await confirmDialog({ title: 'Eliminare il movimento?', message: `${fmtSigned(m.amount)} · ${m.reason}`, okLabel: 'Elimina', destructive: true });
  if (!ok) return;
  data.piggy.movements = data.piggy.movements.filter((x) => x.id !== id);
  // Tolto l'allineamento più recente: la data torna a quello precedente; se non ce ne sono più, il saldo è di nuovo da allineare.
  if (m.kind === 'align' && data.piggy.alignedAt === m.date) {
    const dates = data.piggy.movements.filter((x) => x.kind === 'align').map((x) => x.date).sort();
    data.piggy.alignedAt = dates.length ? dates[dates.length - 1] : null;
    if (!data.piggy.alignedAt) data.piggy.needsAlign = true;
  }
  save();
  renderAll();
  toast('Movimento eliminato');
}
/* ---- Allineamento al saldo reale ---- */
function openAlignSheet() {
  $('a-amount').value = '';
  $('a-current').textContent = fmtEur(piggyBalance());
  $('a-error').hidden = true;
  openSheetEl('sheet-align', 'a-amount');
}
function submitAlign() {
  const target = parseTotal($('a-amount').value);
  if (target === null) return showError('a-error', 'Inserisci il totale reale (es. 1.234,56).', 'a-amount');
  const diff = target - piggyBalance();
  if (Math.abs(diff) > MAX_CENTS) return showError('a-error', 'La differenza con il saldo è troppo grande.', 'a-amount');
  const today = todayStr();
  if (diff !== 0) data.piggy.movements.push({ id: uid(), kind: 'align', date: today, amount: diff, reason: `Allineamento al saldo reale (${fmtEur(target)})` });
  data.piggy.alignedAt = today;
  data.piggy.needsAlign = false;
  save();
  closeSheet();
  renderAll();
  toast(diff !== 0 ? `Saldo allineato: ${fmtSigned(diff)}` : 'Saldo già allineato: nessun movimento');
}
$('pg-align').addEventListener('click', openAlignSheet);
$('align-save').addEventListener('click', submitAlign);
$('align-form').addEventListener('submit', (ev) => { ev.preventDefault(); submitAlign(); });

$('pg-deposit').addEventListener('click', () => openMoveSheet('deposit'));
$('pg-withdraw').addEventListener('click', () => openMoveSheet('withdraw'));
$('move-save').addEventListener('click', submitMove);
$('move-form').addEventListener('submit', (ev) => { ev.preventDefault(); submitMove(); });
$('pg-list').addEventListener('click', (ev) => {
  const del = ev.target.closest('.del');
  if (del) return deleteMove(del.dataset.mv);
  if (ev.target.closest('#pg-more')) { pgLimit += 30; renderPiggy(); }
});

/* ---- Ricorrenti ---- */
function openRecSheet(id) {
  editingRecId = null;
  const r = id ? data.recurring.find((x) => x.id === id) : null;
  $('rec-title').textContent = r ? 'Modifica ricorrente' : 'Nuova ricorrente';
  $('r-name').value = r ? r.name : '';
  $('r-amount').value = r ? centsToInput(r.amount) : '';
  $('r-date').value = r ? r.renewal : todayStr();
  $('r-active').checked = r ? r.active : true;
  $('r-confirm').checked = r ? r.toConfirm : false;
  $('r-confirm-row').hidden = !(r && r.toConfirm);
  setRecFreq(r ? r.freq : 'monthly');
  $('r-delete').hidden = !r;
  $('r-error').hidden = true;
  openSheetEl('sheet-rec', r ? null : 'r-name');
  editingRecId = r ? r.id : null;
}
// Cambiando la data, la data si considera confermata
$('r-date').addEventListener('change', () => { $('r-confirm').checked = false; });

function submitRec() {
  const name = $('r-name').value.trim().slice(0, 40);
  const cents = parseAmount($('r-amount').value);
  const date = $('r-date').value;
  if (!name) return showError('r-error', 'Scrivi il nome della voce.', 'r-name');
  if (cents === null) return showError('r-error', 'Inserisci un importo valido (es. 24,00).', 'r-amount');
  if (!isDateStr(date)) return showError('r-error', 'Inserisci una data di rinnovo valida.');
  const fields = { name, amount: cents, freq: recFreq, renewal: date, active: $('r-active').checked, toConfirm: $('r-confirm').checked };
  if (editingRecId) Object.assign(data.recurring.find((x) => x.id === editingRecId), fields);
  else data.recurring.push({ id: uid(), ...fields });
  save();
  closeSheet();
  renderAll();
  toast('Ricorrente salvata');
}
async function deleteRec(id) {
  const r = data.recurring.find((x) => x.id === id);
  if (!r) return;
  const ok = await confirmDialog({ title: 'Eliminare la voce?', message: `${r.name} · ${fmtEur(r.amount)} ${FREQS[r.freq].per}`, okLabel: 'Elimina', destructive: true });
  if (!ok) return;
  data.recurring = data.recurring.filter((x) => x.id !== id);
  save();
  closeSheet();
  renderAll();
  toast('Voce eliminata');
}
$('rec-add').addEventListener('click', () => openRecSheet());
$('rec-save').addEventListener('click', submitRec);
$('rec-form').addEventListener('submit', (ev) => { ev.preventDefault(); submitRec(); });
$('r-delete').addEventListener('click', () => editingRecId && deleteRec(editingRecId));
$('rec-list').addEventListener('click', (ev) => {
  const main = ev.target.closest('.rec-main');
  if (main) openRecSheet(main.dataset.id);
});
$('rec-list').addEventListener('change', (ev) => {
  const cb = ev.target.closest('input[type="checkbox"][data-id]');
  if (!cb) return;
  const r = data.recurring.find((x) => x.id === cb.dataset.id);
  if (!r) return;
  r.active = cb.checked;
  save();
  renderAll();
});

/* ============ Impostazioni, esporta / importa ============ */
// Cambia l'importo di una voce da una settimana in poi. I cambi futuri già programmati restano;
// le settimane future che avevano lo stesso importo di prima seguono quello nuovo.
function setWeekly(key, cents, from) {
  const list = data.settings.budgets;
  const before = baseBudget(key, from);
  if (before === cents) return;
  if (!list.some((b) => b.from === from)) {
    const cur = list.reduce((c, b) => (b.from <= from ? b : c), list[0]);
    list.push({ ...cur, from });
    list.sort((x, y) => x.from.localeCompare(y.from));
  }
  for (const b of list) {
    if (b.from < from) continue;
    if (b.from > from && b[key] !== before) break;
    b[key] = cents;
  }
}
$('save-budgets').addEventListener('click', () => {
  const values = {};
  for (const c of CATS) {
    const v = parseTotal($('set-' + c.key).value); // accetta anche lo zero
    if (v === null || v < 0) { toast(`Importo non valido: ${c.label}`); return; }
    values[c.key] = v;
  }
  WEEK_CATS.forEach((c) => setWeekly(c.key, values[c.key], weekOf(todayStr())));
  FUND_CATS.forEach((c) => setWeekly(c.key, values[c.key], settingsWeek()));
  const year = settingsYear(), yearly = data.settings.yearly;
  let y = yearly.find((x) => x.from === year);
  if (!y && YEAR_CATS.some((c) => yearly[yearly.length - 1][c.key] !== values[c.key])) { y = { from: year }; yearly.push(y); }
  if (y) YEAR_CATS.forEach((c) => { y[c.key] = values[c.key]; });
  save(); renderAll(); renderSettings();
  toast('Budget aggiornati');
});

async function exportText(json, name) {
  const file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Backup budget' });
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Backup esportato');
}
$('btn-export').addEventListener('click', () => exportText(JSON.stringify(data, null, 2), `budget-backup-${todayStr()}.json`));
$('btn-export-v1').addEventListener('click', () => { const t = safeGet(BACKUP_V1_KEY); if (t) exportText(t, 'budget-copia-prima-aggiornamento-v1.json'); });
$('btn-export-v3').addEventListener('click', () => { const t = safeGet(BACKUP_V3_KEY); if (t) exportText(t, 'budget-copia-prima-aggiornamento-v3.json'); });
$('btn-export-v4').addEventListener('click', () => { const t = safeGet(BACKUP_V4_KEY); if (t) exportText(t, 'budget-copia-prima-aggiornamento-v4.json'); });
$('btn-export-v2').addEventListener('click', () => { const t = safeGet(BACKUP_V2_KEY); if (t) exportText(t, 'budget-copia-prima-aggiornamento-v2.json'); });
$('btn-export-last').addEventListener('click', () => { const t = safeGet(BACKUP_LAST_KEY); if (t) exportText(t, 'budget-copia-prima-ultima-modifica.json'); });
$('btn-export-bad').addEventListener('click', () => { const t = safeGet(CORRUPT_KEY); if (t) exportText(t, 'budget-dati-non-leggibili.json'); });

$('btn-import').addEventListener('click', () => $('file-import').click());
$('file-import').addEventListener('change', async (ev) => {
  const file = ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  let imported, oldFormat = false;
  try {
    const parsed = JSON.parse(await file.text());
    oldFormat = !!parsed && parsed.version < 3; // solo le versioni 1 e 2 richiedono un nuovo allineamento
    imported = migrate(parsed);
  } catch (err) { toast('Importazione fallita: ' + err.message); return; }
  const ok = await confirmDialog({
    title: 'Importare il backup?',
    message: `Verranno sostituiti tutti i dati attuali con ${imported.expenses.length} spese, ${imported.incomes.length} guadagni e ${imported.recurring.length} ricorrenti del backup.` +
      (oldFormat ? ' Il file è di un formato precedente: lo aggiorno e il saldo del salvadanaio va riallineato al totale reale.' : ''),
    okLabel: 'Importa', destructive: true
  });
  if (!ok) return;
  safeSet(BACKUP_LAST_KEY, JSON.stringify(data)); // copia di sicurezza dei dati che stanno per essere sostituiti
  data = imported;
  save(); renderAll(); renderSettings();
  toast('Dati importati');
});

$('btn-clear').addEventListener('click', async () => {
  const one = await confirmDialog({ title: 'Cancellare tutto?', message: 'Spese, guadagni, salvadanaio, ricorrenti e impostazioni verranno eliminati.', okLabel: 'Continua', destructive: true });
  if (!one) return;
  const two = await confirmDialog({ title: 'Ultima conferma', message: 'Questa azione è irreversibile. Vuoi davvero cancellare tutti i dati?', okLabel: 'Cancella tutto', destructive: true });
  if (!two) return;
  safeSet(BACKUP_LAST_KEY, JSON.stringify(data));
  data = blankData();
  save(); renderAll(); renderSettings();
  toast('Dati cancellati');
});

/* ============ Avvio ============ */
// Aggiorna lo schermo al cambio di giorno: quando l'app torna in primo piano e ogni minuto (passaggio di mezzanotte).
let lastDay = null;
function tick() {
  const day = todayStr();
  if (day !== lastDay && !anySheetOpen()) { lastDay = day; renderAll(); }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastDay = null; tick(); } });
setInterval(tick, 60 * 1000);

if (migratedAtLoad) save();
lastDay = todayStr();
renderAll();
showView('week');
if (startupNotice) toast(startupNotice);
if (TEST_DATE) {
  const b = document.createElement('div');
  b.className = 'test-banner';
  b.textContent = `Modalità test · oggi = ${TEST_DATE} · i dati veri non vengono toccati`;
  document.body.prepend(b);
}

if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js')
      .then((reg) => document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }))
      .catch(() => {});
  });
  // Quando arriva una nuova versione dell'app la ricarica da sola (senza interrompere un inserimento in corso)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    const typing = document.activeElement && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
    if (anySheetOpen() || typing) { toast('Aggiornamento pronto: chiudi e riapri l’app'); return; }
    location.reload();
  });
}
