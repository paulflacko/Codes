// Oberfläche des Scanners: Kamera, Bilddatei, Einfügen aus der Zwischenablage.
import { parseContent, FORMAT_LABELS, FORMAT_TO_BCID, PRODUCT_FORMATS, type Parsed } from './parse';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export interface ScanCallbacks {
  /** Inhalt in den Generator übernehmen */
  openInGenerator(templateId: string, values: Record<string, string>): void;
  /** Reinen Barcode (EAN, Code 128 …) im passenden Codetyp öffnen */
  openPlain(bcid: string, text: string): void;
}

interface ScanEntry {
  text: string;
  format: string;
  ts: number;
}

const HKEY = 'codes:scans';
const loadScans = (): ScanEntry[] => {
  try {
    return JSON.parse(localStorage.getItem(HKEY) ?? '[]') as ScanEntry[];
  } catch {
    return [];
  }
};
const saveScans = (l: ScanEntry[]) => {
  try {
    localStorage.setItem(HKEY, JSON.stringify(l.slice(0, 20)));
  } catch {
    /* ignorieren */
  }
};

let stream: MediaStream | null = null;
let running = false;
let initialized = false;

export function initScanView(cb: ScanCallbacks) {
  if (initialized) return;
  initialized = true;
  const video = $<HTMLVideoElement>('cam');
  const camWrap = $('cam-wrap');
  const startBtn = $<HTMLButtonElement>('cam-start');
  const stopBtn = $<HTMLButtonElement>('cam-stop');
  const fileInput = $<HTMLInputElement>('scan-file');
  const error = $('scan-error');
  const status = $('scan-status');
  const resultCard = $('scan-result');
  const historyCard = $('scan-history-card');
  const historyList = $('scan-history');
  let scans = loadScans();

  const detectLazy = async (src: ImageBitmapSource) => (await import('./detector')).detect(src);

  function setError(msg: string) {
    error.textContent = msg;
  }

  function stopCamera() {
    running = false;
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
    camWrap.hidden = true;
    startBtn.hidden = false;
    stopBtn.hidden = true;
  }

  async function startCamera() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Dieser Browser erlaubt keinen Kamerazugriff. Tipp: Foto machen und über „Bild wählen“ scannen.');
      return;
    }
    try {
      status.textContent = 'Kamera wird gestartet …';
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
      video.srcObject = stream;
      await video.play();
      camWrap.hidden = false;
      startBtn.hidden = true;
      stopBtn.hidden = false;
      status.textContent = 'Code ins Bild halten …';
      running = true;
      loop();
    } catch (e) {
      stopCamera();
      status.textContent = '';
      const name = e instanceof DOMException ? e.name : '';
      setError(
        name === 'NotAllowedError'
          ? 'Kamerazugriff wurde abgelehnt. Bitte in den Browser-Einstellungen erlauben.'
          : name === 'NotFoundError'
            ? 'Keine Kamera gefunden.'
            : 'Die Kamera konnte nicht gestartet werden (Kamerazugriff geht nur über https).',
      );
    }
  }

  async function loop() {
    while (running) {
      if (video.readyState >= 2) {
        try {
          const found = await detectLazy(video);
          if (found.length) {
            stopCamera();
            navigator.vibrate?.(80);
            show(found[0].rawValue, found[0].format, found.length);
            return;
          }
        } catch (e) {
          stopCamera();
          setError(`Scanner konnte nicht geladen werden: ${e instanceof Error ? e.message : e}`);
          return;
        }
      }
      await new Promise((r) => setTimeout(r, 180));
    }
  }

  async function scanImage(blob: Blob) {
    setError('');
    resultCard.hidden = true;
    status.textContent = 'Bild wird untersucht …';
    try {
      const bmp = await createImageBitmap(blob);
      const found = await detectLazy(bmp);
      bmp.close();
      status.textContent = '';
      if (!found.length) {
        setError('Im Bild wurde kein Code gefunden. Tipp: näher heran, scharf und gerade fotografieren.');
        return;
      }
      show(found[0].rawValue, found[0].format, found.length);
    } catch {
      status.textContent = '';
      setError('Das Bild konnte nicht gelesen werden.');
    }
  }

  function download(name: string, type: string, content: string) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function button(label: string, onClick: () => void, primary = false): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (primary) b.className = 'primary';
    b.addEventListener('click', onClick);
    return b;
  }

  function render(parsed: Parsed, raw: string, format: string, count: number) {
    let p = parsed;
    // Reine Barcodes: passender Titel und Generator-Typ statt QR-Text
    const plainBcid = p.kind === 'text' && format !== 'qr_code' ? FORMAT_TO_BCID[format] : undefined;
    if (p.kind === 'text' && PRODUCT_FORMATS.has(format)) p = { ...p, title: 'Artikelnummer (GTIN)', fields: [{ label: 'Nummer', value: raw }] };
    const title = document.createElement('h2');
    title.textContent = p.title;
    const meta = document.createElement('p');
    meta.className = 'hint';
    meta.textContent = `${FORMAT_LABELS[format] ?? format}${count > 1 ? ` · ${count} Codes im Bild, der erste wird angezeigt` : ''}`;
    const dl = document.createElement('dl');
    dl.className = 'fields';
    for (const f of p.fields) {
      const dt = document.createElement('dt');
      dt.textContent = f.label;
      const dd = document.createElement('dd');
      if (f.secret) {
        const span = document.createElement('span');
        span.textContent = '••••••••';
        const toggle = button('anzeigen', () => {
          const shown = span.textContent !== '••••••••';
          span.textContent = shown ? '••••••••' : f.value;
          toggle.textContent = shown ? 'anzeigen' : 'verbergen';
        });
        toggle.className = 'mini';
        const copy = button('kopieren', () => copyText(f.value, `${f.label} kopiert.`));
        copy.className = 'mini';
        dd.append(span, ' ', toggle, ' ', copy);
      } else {
        dd.textContent = f.value;
      }
      dl.append(dt, dd);
    }
    const actions = document.createElement('div');
    actions.className = 'actions';
    if (p.url) {
      const a = document.createElement('a');
      a.href = p.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'btn primary';
      a.textContent = p.kind === 'geo' ? 'Karte öffnen' : 'Link öffnen';
      actions.append(a);
    }
    if (p.file) actions.append(button(p.kind === 'event' ? 'Termin speichern (.ics)' : 'Kontakt speichern (.vcf)', () => download(p.file!.name, p.file!.type, p.file!.content), !p.url));
    actions.append(button('Text kopieren', () => copyText(raw, 'Inhalt kopiert.')));
    if (plainBcid) actions.append(button('Im Generator bearbeiten', () => cb.openPlain(plainBcid, raw)));
    else if (p.template) actions.append(button('Im Generator bearbeiten', () => cb.openInGenerator(p.template!.id, p.template!.values)));
    actions.append(button('Nochmal scannen', () => startCamera()));
    const rawBox = document.createElement('details');
    const sum = document.createElement('summary');
    sum.className = 'hint';
    sum.textContent = 'Rohdaten';
    const pre = document.createElement('pre');
    pre.className = 'payload';
    pre.textContent = raw;
    rawBox.append(sum, pre);
    const note = document.createElement('p');
    note.className = 'hint';
    if (p.url && p.kind === 'url') note.textContent = 'Prüfe die Adresse, bevor du den Link öffnest – QR-Codes können auf gefälschte Seiten führen.';
    resultCard.replaceChildren(title, meta, dl, ...(note.textContent ? [note] : []), actions, rawBox);
    resultCard.hidden = false;
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function copyText(t: string, msg: string) {
    try {
      await navigator.clipboard.writeText(t);
      status.textContent = msg;
    } catch {
      status.textContent = 'Kopieren nicht möglich.';
    }
  }

  function show(raw: string, format: string, count = 1) {
    scans = [{ text: raw, format, ts: Date.now() }, ...scans.filter((s) => s.text !== raw)];
    saveScans(scans);
    drawHistory();
    status.textContent = '';
    render(parseContent(raw), raw, format, count);
  }

  function drawHistory() {
    historyCard.hidden = scans.length === 0;
    historyList.replaceChildren(
      ...scans.slice(0, 20).map((s) => {
        const li = document.createElement('li');
        const open = document.createElement('button');
        open.type = 'button';
        open.className = 'h-open';
        const p = parseContent(s.text);
        open.textContent = `${p.title}: ${(p.fields[0]?.value ?? s.text).split('\n')[0].slice(0, 60)}`;
        open.title = new Date(s.ts).toLocaleString('de-DE');
        open.addEventListener('click', () => render(p, s.text, s.format, 1));
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'h-icon';
        del.textContent = '✕';
        del.title = 'Entfernen';
        del.addEventListener('click', () => {
          scans = scans.filter((x) => x !== s);
          saveScans(scans);
          drawHistory();
        });
        li.append(open, del);
        return li;
      }),
    );
  }

  startBtn.addEventListener('click', startCamera);
  stopBtn.addEventListener('click', stopCamera);
  fileInput.addEventListener('change', () => {
    const f = fileInput.files?.[0];
    if (f) void scanImage(f);
    fileInput.value = '';
  });
  document.addEventListener('paste', (e) => {
    if ($('scan-view').hidden) return;
    const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
    const file = item?.getAsFile();
    if (file) {
      e.preventDefault();
      void scanImage(file);
    }
  });
  drawHistory();
  // Detektor im Hintergrund vorladen
  void import('./detector').then((m) => m.getDetector()).catch(() => undefined);
}

export function stopScanner() {
  if (stream) (document.getElementById('cam-stop') as HTMLButtonElement | null)?.click();
}
