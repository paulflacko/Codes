import type { RenderOptions } from 'bwip-js/browser';
import { findSymbology } from './symbologies';

export interface RenderSettings {
  bcid: string;
  text: string;
  scale: number; // 1–10
  barColor: string; // #rrggbb
  backgroundColor: string; // #rrggbb
  showText: boolean; // nur 1D
  eclevel?: 'L' | 'M' | 'Q' | 'H'; // nur QR
}

/** Baut die Optionen für bwip-js aus den Einstellungen der Oberfläche. */
export function toBwipOptions(s: RenderSettings): RenderOptions {
  const sym = findSymbology(s.bcid);
  const opts: RenderOptions = {
    bcid: s.bcid,
    text: s.text,
    scale: Math.min(10, Math.max(1, Math.round(s.scale))),
    barcolor: s.barColor.replace('#', ''),
    backgroundcolor: s.backgroundColor.replace('#', ''),
    paddingwidth: sym.kind === '2d' ? 4 : 10,
    paddingheight: sym.kind === '2d' ? 4 : 6,
  };
  if (sym.kind === '1d') {
    opts.height = 15; // mm
    opts.includetext = s.showText;
    opts.textxalign = 'center';
  }
  if (s.bcid === 'qrcode' && s.eclevel) (opts as RenderOptions & { eclevel?: string }).eclevel = s.eclevel;
  return opts;
}

/** Macht aus bwip-js-Fehlermeldungen etwas Verständliches. */
export function friendlyError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const msg = raw.replace(/^bwipp?\.\w+#?\d*:\s*/, '');
  if (/badCheckDigit|Incorrect checksum|check digit/i.test(raw)) return 'Die Prüfziffer stimmt nicht. Tipp: Prüfziffer weglassen, sie wird automatisch berechnet.';
  if (/badLength|must be \d+ or \d+ digits|length/i.test(raw)) return `Falsche Länge. ${msg}`;
  if (/badCharacter|must contain only|digits/i.test(raw)) return `Unzulässige Zeichen. ${msg}`;
  if (/too long|exceed|maximum/i.test(raw)) return 'Der Inhalt ist zu lang für diesen Codetyp.';
  return `Code konnte nicht erzeugt werden: ${msg}`;
}
