# Roadmap – Codes

Code-Generator und Scanner für QR-Codes und Barcodes. Läuft komplett im Browser (GitHub Pages, PWA, offline nutzbar). Eingaben verlassen das Gerät nicht.

Legende: `[x]` erledigt · `[ ]` offen · 🚧 in Arbeit

---

## v0.1 – Grundgerüst & MVP (Issue #1) ✅
- [x] Projekt-Setup: Vite + TypeScript, Vitest, Ordnerstruktur
- [x] Automatisches Deployment auf GitHub Pages per GitHub Actions
- [x] PWA: Manifest, Icons, Service Worker (offline)
- [x] Code-Engine auf Basis von bwip-js (einheitlich für 1D/2D)
- [x] QR-Vorlagen: Text, URL, WLAN, Visitenkarte (vCard), E-Mail, Telefon, SMS, Standort, GiroCode (SEPA)
- [x] 1D-Codes: EAN-13, EAN-8, UPC-A, Code 128, Code 39, ITF-14
- [x] 2D-Codes: QR, Data Matrix, Aztec, PDF417
- [x] Eingabeprüfung mit verständlicher Fehlermeldung (z. B. EAN-Prüfziffer)
- [x] Export als PNG und SVG, Kopieren in die Zwischenablage
- [x] Einstellungen: Größe, Vorder-/Hintergrundfarbe, Fehlerkorrektur (QR), Klartext unter dem Barcode
- [x] Dark Mode, Handy-taugliches Layout
- [x] Unit-Tests für die Vorlagen (Payload-Erzeugung)

## v0.2 – Mehr Formate & Komfort (Issue #3) ✅
- [x] Weitere 1D-Codes: UPC-E, ISBN, ISSN, GS1-128, Code 39 Extended, Code 93, Codabar, MSI, Pharmacode
- [x] Weitere 2D-Codes: Micro-QR, MaxiCode, GS1 Data Matrix
- [x] Codetypen nach Einsatzzweck gruppiert (QR & 2D, Handel, Industrie & Logistik, Spezial)
- [x] QR-Vorlagen: Kalendertermin (iCal, auch ganztägig), MeCard
- [x] Ruhezone einstellbar
- [x] Verlauf der zuletzt erzeugten Codes (lokal gespeichert, Klick stellt wieder her)
- [x] Favoriten / gemerkte Codes (z. B. eigenes WLAN)

## v0.3 – Scanner
- [ ] Scanner über die Kamera (BarcodeDetector-API, Fallback zxing-wasm)
- [ ] Scannen aus einem Bild / Screenshot
- [ ] Erkannte Inhalte auswerten: Link öffnen, WLAN-Daten anzeigen, Kontakt übernehmen
- [ ] Scan-Verlauf

## v0.4 – Serien & Etiketten
- [ ] Serienerzeugung aus CSV (eine Zeile = ein Code)
- [ ] Fortlaufende Nummern (Präfix + Zähler)
- [ ] Etikettendruck: Layouts für gängige Etikettenbögen (z. B. Avery/Herma A4), freie Rastergröße
- [ ] Export als PDF (Etikettenbogen) und ZIP (Einzelbilder)
- [ ] Vorlagen für Kabel-, Geräte- und Verteilerbeschriftung

## v0.5 – Gestaltung
- [ ] Logo in der Mitte des QR-Codes (mit automatischer Fehlerkorrektur H)
- [ ] Rahmen mit Text („Scan mich“)
- [ ] Export als PDF in definierter Größe (mm)

## Später / Ideen
- [ ] QR-Vorlagen für Zahlungslinks (z. B. PayPal.me) und App-Store-Links
- [ ] Linting/Formatierung (ESLint, Prettier)
- [ ] Startseite paulflacko.github.io verlinkt alle Tools
- [ ] Mehrsprachigkeit (DE/EN)
- [ ] Teilen-Funktion (Web Share API)

---

## Änderungsprotokoll
- 2026-12-10: Roadmap angelegt.
- 2026-12-10: v0.1 umgesetzt (PR zu Issue #1): 9 QR-Vorlagen, 10 Codetypen, PNG/SVG-Export, PWA, Pages-Deployment, 16 Tests.
- 2026-12-10: v0.2 umgesetzt (PR zu Issue #3): 22 Codetypen in 4 Gruppen, Termin- und MeCard-Vorlage, Ruhezone, Verlauf & Favoriten, 25 Tests.
