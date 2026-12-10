import './base.css';
import './app.css';
import bwip from 'bwip-js/browser';
import { symbologies, findSymbology, GROUPS } from './symbologies';
import { addEntry, entryKey, loadHistory, removeEntry, saveHistory, sortEntries, togglePin, type HistoryEntry } from './history';
import { templates, defaultValues, ValidationError, type QrTemplate, type Values, type Field } from './templates';
import { toBwipOptions, friendlyError, type RenderSettings, type QuietZone } from './render';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const typeSel = $<HTMLSelectElement>('type');
const typeHint = $('type-hint');
const qrArea = $('qr-area');
const plainArea = $('plain-area');
const plain = $<HTMLInputElement>('plain');
const tabs = $('tpl-tabs');
const fieldsBox = $('tpl-fields');
const scale = $<HTMLInputElement>('scale');
const scaleVal = $('scale-val');
const bar = $<HTMLInputElement>('bar');
const bg = $<HTMLInputElement>('bg');
const ec = $<HTMLSelectElement>('ec');
const ecWrap = $('ec-wrap');
const showText = $<HTMLInputElement>('showtext');
const quiet = $<HTMLSelectElement>('quiet');
const textWrap = $('text-wrap');
const canvas = $<HTMLCanvasElement>('canvas');
const errorBox = $('error');
const statusBox = $('status');
const payloadBox = $('payload');
const buttons = ['dl-png', 'dl-svg', 'copy', 'pin'].map((id) => $<HTMLButtonElement>(id));

let template: QrTemplate = templates[0];
const valuesByTemplate = new Map<string, Values>(templates.map((t) => [t.id, defaultValues(t)]));
const plainByType = new Map<string, string>();

// ---------- Codetyp-Auswahl ----------
for (const label of GROUPS) {
  const group = document.createElement('optgroup');
  group.label = label;
  for (const s of symbologies.filter((x) => x.group === label)) group.append(new Option(s.label, s.id));
  typeSel.append(group);
}

// ---------- Vorlagen ----------
function renderTabs() {
  tabs.replaceChildren(
    ...templates.map((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.role = 'tab';
      b.textContent = t.label;
      b.setAttribute('aria-selected', String(t.id === template.id));
      b.addEventListener('click', () => {
        template = t;
        renderTabs();
        renderFields();
        update();
      });
      return b;
    }),
  );
}

function fieldInput(f: Field, values: Values): HTMLElement {
  const id = `f-${template.id}-${f.key}`;
  const onInput = (val: string) => {
    values[f.key] = val;
    update();
  };
  if (f.type === 'checkbox') {
    const wrap = document.createElement('label');
    wrap.className = 'check';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = id;
    cb.checked = values[f.key] === 'true';
    cb.addEventListener('change', () => onInput(String(cb.checked)));
    wrap.append(cb, ` ${f.label}`);
    return wrap;
  }
  const wrap = document.createElement('div');
  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = f.label + (f.required ? ' *' : '');
  let input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  if (f.type === 'select') {
    input = document.createElement('select');
    for (const o of f.options ?? []) input.append(new Option(o.label, o.value));
  } else if (f.type === 'textarea') {
    input = document.createElement('textarea');
  } else {
    input = document.createElement('input');
    input.type = f.type === 'number' ? 'text' : f.type;
    if (f.type === 'number') input.inputMode = 'decimal';
  }
  input.id = id;
  input.value = values[f.key] ?? '';
  if ('placeholder' in input && f.placeholder) input.placeholder = f.placeholder;
  input.addEventListener('input', () => onInput(input.value));
  wrap.append(label, input);
  if (f.hint) {
    const h = document.createElement('p');
    h.className = 'hint';
    h.textContent = f.hint;
    wrap.append(h);
  }
  return wrap;
}

function renderFields() {
  const values = valuesByTemplate.get(template.id)!;
  fieldsBox.replaceChildren(...template.fields.map((f) => fieldInput(f, values)));
  if (template.eclevel) ec.value = template.eclevel;
  ec.disabled = Boolean(template.eclevel);
}

function onTypeChange() {
  const sym = findSymbology(typeSel.value);
  typeHint.textContent = sym.hint;
  const isQr = sym.id === 'qrcode';
  qrArea.hidden = !isQr;
  plainArea.hidden = isQr;
  ecWrap.hidden = !isQr;
  textWrap.hidden = sym.kind !== '1d';
  if (!isQr) {
    plain.value = plainByType.get(sym.id) ?? sym.example;
    plain.placeholder = sym.example;
  } else {
    ec.disabled = Boolean(template.eclevel);
  }
  update();
}

// ---------- Erzeugen ----------
function currentSettings(): RenderSettings | null {
  const sym = findSymbology(typeSel.value);
  let text: string;
  if (sym.id === 'qrcode') {
    text = template.build(valuesByTemplate.get(template.id)!);
  } else {
    text = plain.value;
    if (!text.trim()) throw new ValidationError('Bitte einen Inhalt eingeben.');
  }
  return {
    bcid: sym.id,
    text,
    scale: Number(scale.value),
    barColor: bar.value,
    backgroundColor: bg.value,
    showText: showText.checked,
    eclevel: template.eclevel ?? (ec.value as RenderSettings['eclevel']),
    quiet: quiet.value as QuietZone,
  };
}

let pending = 0;
function update() {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(draw);
}

function setOk(ok: boolean) {
  buttons.forEach((b) => (b.disabled = !ok));
  canvas.style.opacity = ok ? '1' : '0.25';
}

function draw() {
  scaleVal.textContent = scale.value;
  statusBox.textContent = '';
  try {
    const s = currentSettings()!;
    bwip.toCanvas(canvas, toBwipOptions(s));
    payloadBox.textContent = s.text;
    errorBox.textContent = '';
    setOk(true);
  } catch (e) {
    errorBox.textContent = e instanceof ValidationError ? e.message : friendlyError(e);
    // Leere Pflichtfelder sind kein Fehler, sondern nur ein Hinweis
    errorBox.classList.toggle('hint', e instanceof ValidationError && e.message.startsWith('Bitte'));
    setOk(false);
  }
}

// ---------- Export ----------
function fileBase(): string {
  const sym = findSymbology(typeSel.value);
  const name = sym.id === 'qrcode' ? `qr-${template.id}` : sym.id;
  return name;
}

function download(blob: Blob, filename: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

$('dl-png').addEventListener('click', () => {
  remember();
  canvas.toBlob((b) => b && download(b, `${fileBase()}.png`), 'image/png');
});

$('dl-svg').addEventListener('click', () => {
  const s = currentSettings();
  if (!s) return;
  remember();
  const svg = bwip.toSVG(toBwipOptions(s));
  download(new Blob([svg], { type: 'image/svg+xml' }), `${fileBase()}.svg`);
});

$('copy').addEventListener('click', async () => {
  try {
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej()), 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    remember();
    statusBox.textContent = 'Bild in die Zwischenablage kopiert.';
  } catch {
    statusBox.textContent = 'Kopieren wird von diesem Browser nicht unterstützt – bitte herunterladen.';
  }
});

// ---------- Verlauf & Favoriten ----------
let history = loadHistory();
const historyCard = $('history-card');
const historyList = $('history');

function currentEntry(): HistoryEntry {
  const sym = findSymbology(typeSel.value);
  if (sym.id === 'qrcode') {
    const values = { ...valuesByTemplate.get(template.id)! };
    const main = template.fields.find((f) => f.required && values[f.key]?.trim()) ?? template.fields.find((f) => values[f.key]?.trim() && f.type !== 'checkbox');
    const detail = main ? values[main.key].trim().split('\n')[0].slice(0, 60) : '';
    return { bcid: sym.id, template: template.id, values, label: `QR · ${template.label}${detail ? ': ' + detail : ''}`, ts: Date.now() };
  }
  return { bcid: sym.id, text: plain.value, label: `${sym.label}: ${plain.value.slice(0, 60)}`, ts: Date.now() };
}

function remember(pin = false) {
  if (errorBox.textContent) return;
  history = addEntry(history, { ...currentEntry(), pinned: pin || undefined });
  saveHistory(history);
  drawHistory();
}

function restore(e: HistoryEntry) {
  typeSel.value = e.bcid;
  if (e.bcid === 'qrcode' && e.template) {
    const t = templates.find((x) => x.id === e.template);
    if (t) {
      template = t;
      valuesByTemplate.set(t.id, { ...defaultValues(t), ...(e.values ?? {}) });
      renderTabs();
      renderFields();
    }
  } else if (e.text !== undefined) {
    plainByType.set(e.bcid, e.text);
  }
  onTypeChange();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function drawHistory() {
  const list = sortEntries(history);
  historyCard.hidden = list.length === 0;
  historyList.replaceChildren(
    ...list.map((e) => {
      const key = entryKey(e);
      const li = document.createElement('li');
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'h-open';
      open.textContent = e.label;
      open.title = 'Wiederherstellen';
      open.addEventListener('click', () => restore(e));
      const star = document.createElement('button');
      star.type = 'button';
      star.className = 'h-icon';
      star.textContent = e.pinned ? '★' : '☆';
      star.title = e.pinned ? 'Nicht mehr merken' : 'Merken';
      star.addEventListener('click', () => {
        history = togglePin(history, key);
        saveHistory(history);
        drawHistory();
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'h-icon';
      del.textContent = '✕';
      del.title = 'Entfernen';
      del.addEventListener('click', () => {
        history = removeEntry(history, key);
        saveHistory(history);
        drawHistory();
      });
      li.append(star, open, del);
      return li;
    }),
  );
}

$('pin').addEventListener('click', () => {
  remember(true);
  statusBox.textContent = 'Gemerkt – siehe „Favoriten & zuletzt verwendet“.';
});

// ---------- Modus: Erzeugen / Scannen ----------
function openInGenerator(templateId: string, values: Record<string, string>) {
  const t = templates.find((x) => x.id === templateId);
  if (!t) return;
  typeSel.value = 'qrcode';
  template = t;
  valuesByTemplate.set(t.id, { ...defaultValues(t), ...values });
  renderTabs();
  renderFields();
  onTypeChange();
  location.hash = '';
}

function openPlain(bcid: string, text: string) {
  if (!symbologies.some((s) => s.id === bcid)) return;
  typeSel.value = bcid;
  plainByType.set(bcid, text);
  onTypeChange();
  location.hash = '';
}

async function route() {
  const scan = location.hash === '#scan';
  $('gen-view').hidden = scan;
  $('scan-view').hidden = !scan;
  $('mode-gen').toggleAttribute('aria-current', !scan);
  $('mode-scan').toggleAttribute('aria-current', scan);
  if ($('mode-gen').hasAttribute('aria-current')) $('mode-gen').setAttribute('aria-current', 'page');
  if ($('mode-scan').hasAttribute('aria-current')) $('mode-scan').setAttribute('aria-current', 'page');
  const view = await import('./scan-view');
  if (scan) view.initScanView({ openInGenerator, openPlain });
  else view.stopScanner();
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => void route());

// ---------- Ereignisse ----------
typeSel.addEventListener('change', onTypeChange);
plain.addEventListener('input', () => {
  plainByType.set(typeSel.value, plain.value);
  update();
});
for (const el of [scale, bar, bg, ec, showText, quiet]) el.addEventListener('input', update);

renderTabs();
renderFields();
onTypeChange();
drawHistory();
if (location.hash === '#scan') void route();
