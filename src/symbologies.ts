// Unterstützte Codetypen. `id` ist der bwip-js-Name (bcid).

export interface Symbology {
  id: string;
  label: string;
  kind: '2d' | '1d';
  group: string;
  example: string;
  hint: string;
}

export const GROUPS = ['QR & 2D-Codes', 'Handel', 'Industrie & Logistik', 'Spezial'] as const;

export const symbologies: Symbology[] = [
  // ---------- QR & 2D ----------
  { id: 'qrcode', label: 'QR-Code', kind: '2d', group: GROUPS[0], example: 'https://example.com', hint: 'Der Standard für Handys. Vorlagen für WLAN, Visitenkarte, GiroCode, Termine u. v. m.' },
  { id: 'microqrcode', label: 'Micro-QR', kind: '2d', group: GROUPS[0], example: '12345', hint: 'Sehr kleiner QR-Code für kurze Inhalte (max. ca. 35 Ziffern bzw. 21 Zeichen), z. B. auf Platinen.' },
  { id: 'datamatrix', label: 'Data Matrix', kind: '2d', group: GROUPS[0], example: 'Seriennummer 12345', hint: 'Sehr kompakt, verbreitet in Industrie und Elektronik (Bauteilkennzeichnung).' },
  { id: 'gs1datamatrix', label: 'GS1 Data Matrix', kind: '2d', group: GROUPS[0], example: '(01)09521234543213(17)261231(10)ABC123', hint: 'Data Matrix mit GS1-Datenbezeichnern in Klammern, z. B. (01) GTIN, (17) Verfallsdatum JJMMTT, (10) Charge.' },
  { id: 'azteccode', label: 'Aztec', kind: '2d', group: GROUPS[0], example: 'Ticket 0815', hint: 'Braucht keine Ruhezone, verbreitet bei Bahn- und Flugtickets.' },
  { id: 'pdf417', label: 'PDF417', kind: '2d', group: GROUPS[0], example: 'Mustermann;Max;1980-01-01', hint: 'Gestapelter Code für größere Datenmengen, z. B. auf Ausweisen und Frachtpapieren.' },
  { id: 'maxicode', label: 'MaxiCode', kind: '2d', group: GROUPS[0], example: 'Paket 4711 nach Musterstadt', hint: 'Fester Größe, verwendet von Paketdiensten (z. B. UPS) zur Sortierung.' },
  // ---------- Handel ----------
  { id: 'ean13', label: 'EAN-13 / GTIN-13', kind: '1d', group: GROUPS[1], example: '4006381333931', hint: '12 Ziffern (Prüfziffer wird ergänzt) oder 13 Ziffern mit korrekter Prüfziffer. Artikelnummern im Handel.' },
  { id: 'ean8', label: 'EAN-8', kind: '1d', group: GROUPS[1], example: '96385074', hint: '7 Ziffern (Prüfziffer wird ergänzt) oder 8 Ziffern. Für kleine Verpackungen.' },
  { id: 'upca', label: 'UPC-A', kind: '1d', group: GROUPS[1], example: '036000291452', hint: '11 oder 12 Ziffern. Artikelnummern in Nordamerika.' },
  { id: 'upce', label: 'UPC-E', kind: '1d', group: GROUPS[1], example: '01234565', hint: 'Kurzform von UPC-A: 7 oder 8 Ziffern, beginnt mit 0 oder 1.' },
  { id: 'isbn', label: 'ISBN (Bücher)', kind: '1d', group: GROUPS[1], example: '978-3-16-148410-0', hint: 'ISBN-13 mit Bindestrichen, z. B. 978-3-16-148410-0. Wird als EAN-13 mit ISBN-Klartext gedruckt.' },
  { id: 'issn', label: 'ISSN (Zeitschriften)', kind: '1d', group: GROUPS[1], example: '0317-8471', hint: 'ISSN im Format NNNN-NNNC, z. B. 0317-8471.' },
  // ---------- Industrie & Logistik ----------
  { id: 'code128', label: 'Code 128', kind: '1d', group: GROUPS[2], example: 'K-UV1/23-NYM', hint: 'Alle ASCII-Zeichen, kompakt. Gut für Etiketten, Kabel- und Inventarnummern.' },
  { id: 'gs1-128', label: 'GS1-128 (EAN-128)', kind: '1d', group: GROUPS[2], example: '(01)09521234543213(17)261231(10)ABC123', hint: 'Code 128 mit GS1-Datenbezeichnern in Klammern – für Paletten- und Versandetiketten.' },
  { id: 'code39', label: 'Code 39', kind: '1d', group: GROUPS[2], example: 'ABC-123', hint: 'Großbuchstaben, Ziffern und - . $ / + % Leerzeichen. Alt, aber weit verbreitet.' },
  { id: 'code39ext', label: 'Code 39 Extended', kind: '1d', group: GROUPS[2], example: 'Abc-123', hint: 'Code 39 mit vollem ASCII-Zeichensatz (auch Kleinbuchstaben).' },
  { id: 'code93', label: 'Code 93', kind: '1d', group: GROUPS[2], example: 'CODE-93', hint: 'Kompakter als Code 39, gleiche Zeichen. Wird z. B. in der Post-Logistik genutzt.' },
  { id: 'itf14', label: 'ITF-14', kind: '1d', group: GROUPS[2], example: '1540014128876', hint: '13 Ziffern (Prüfziffer wird ergänzt) oder 14 Ziffern. Für Umkartons in der Logistik.' },
  // ---------- Spezial ----------
  { id: 'rationalizedCodabar', label: 'Codabar', kind: '1d', group: GROUPS[3], example: 'A123456B', hint: 'Ziffern und - $ : / . +, Start/Stopp A–D. Bibliotheken, Blutbanken, Paketdienste.' },
  { id: 'msi', label: 'MSI Plessey', kind: '1d', group: GROUPS[3], example: '1234567', hint: 'Nur Ziffern. Lager- und Regalbeschriftung.' },
  { id: 'pharmacode', label: 'Pharmacode', kind: '1d', group: GROUPS[3], example: '1234', hint: 'Zahl von 3 bis 131070. Kontrollcode auf Medikamentenverpackungen.' },
];

export function findSymbology(id: string): Symbology {
  const s = symbologies.find((x) => x.id === id);
  if (!s) throw new Error(`Unbekannter Codetyp: ${id}`);
  return s;
}
