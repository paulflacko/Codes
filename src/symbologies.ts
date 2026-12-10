// Unterstützte Codetypen. `id` ist der bwip-js-Name (bcid).

export interface Symbology {
  id: string;
  label: string;
  kind: '2d' | '1d';
  example: string;
  hint: string;
}

export const symbologies: Symbology[] = [
  { id: 'qrcode', label: 'QR-Code', kind: '2d', example: 'https://example.com', hint: 'Der Standard für Handys. Vorlagen für WLAN, Visitenkarte, GiroCode u. v. m.' },
  { id: 'datamatrix', label: 'Data Matrix', kind: '2d', example: 'Seriennummer 12345', hint: 'Sehr kompakt, verbreitet in Industrie und Elektronik (Bauteilkennzeichnung).' },
  { id: 'azteccode', label: 'Aztec', kind: '2d', example: 'Ticket 0815', hint: 'Braucht keine Ruhezone, verbreitet bei Bahn- und Flugtickets.' },
  { id: 'pdf417', label: 'PDF417', kind: '2d', example: 'Mustermann;Max;1980-01-01', hint: 'Gestapelter Code für größere Datenmengen, z. B. auf Ausweisen und Frachtpapieren.' },
  { id: 'ean13', label: 'EAN-13', kind: '1d', example: '4006381333931', hint: '12 Ziffern (Prüfziffer wird ergänzt) oder 13 Ziffern mit korrekter Prüfziffer. Artikelnummern im Handel.' },
  { id: 'ean8', label: 'EAN-8', kind: '1d', example: '96385074', hint: '7 Ziffern (Prüfziffer wird ergänzt) oder 8 Ziffern. Für kleine Verpackungen.' },
  { id: 'upca', label: 'UPC-A', kind: '1d', example: '036000291452', hint: '11 oder 12 Ziffern. Artikelnummern in Nordamerika.' },
  { id: 'code128', label: 'Code 128', kind: '1d', example: 'K-UV1/23-NYM', hint: 'Alle ASCII-Zeichen, kompakt. Gut für Etiketten, Kabel- und Inventarnummern.' },
  { id: 'code39', label: 'Code 39', kind: '1d', example: 'ABC-123', hint: 'Großbuchstaben, Ziffern und - . $ / + % Leerzeichen. Alt, aber weit verbreitet.' },
  { id: 'itf14', label: 'ITF-14', kind: '1d', example: '1540014128876', hint: '13 Ziffern (Prüfziffer wird ergänzt) oder 14 Ziffern. Für Umkartons in der Logistik.' },
];

export function findSymbology(id: string): Symbology {
  const s = symbologies.find((x) => x.id === id);
  if (!s) throw new Error(`Unbekannter Codetyp: ${id}`);
  return s;
}
