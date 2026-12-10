# Roadmap – Codes

Code-Generator und Scanner für QR-Codes und Barcodes. Läuft komplett im Browser (GitHub Pages, PWA, offline nutzbar). Eingaben verlassen das Gerät nicht.

Legende: `[x]` erledigt · `[ ]` offen · 🚧 in Arbeit

---

## v0.1 – Grundgerüst & MVP (Issue #1)
- [ ] Projekt-Setup: Vite + TypeScript, Ordnerstruktur, Lint/Format
- [ ] Automatisches Deployment auf GitHub Pages per GitHub Actions
- [ ] PWA: Manifest, Icons, Service Worker (offline)
- [ ] Code-Engine auf Basis von bwip-js (einheitlich für 1D/2D)
- [ ] QR-Vorlagen: Text, URL, WLAN, Visitenkarte (vCard), E-Mail, Telefon, SMS, Standort, GiroCode (SEPA)
- [ ] 1D-Codes: EAN-13, EAN-8, UPC-A, Code 128, Code 39, ITF-14
- [ ] 2D-Codes: QR, Data Matrix, Aztec, PDF417
- [ ] Eingabeprüfung mit verständlicher Fehlermeldung (z. B. EAN-Prüfziffer)
- [ ] Export als PNG und SVG, Kopieren in die Zwischenablage
- [ ] Einstellungen: Größe, Vorder-/Hintergrundfarbe, Ruhezone, Klartext unter dem Barcode
- [ ] Dark Mode, Handy-taugliches Layout
- [ ] Unit-Tests für die Vorlagen (Payload-Erzeugung)

## v0.2 – Mehr Formate & Komfort
- [ ] Weitere 1D-Codes: UPC-E, ISBN, ISSN, GS1-128, Code 93, Codabar, MSI, Pharmacode
- [ ] Weitere 2D-Codes: Micro-QR, MaxiCode, GS1 Data Matrix
- [ ] QR-Vorlagen: Kalendertermin (iCal), MeCard, Kryptowährungs-/Zahlungslinks (ohne Wallet-Anbindung)
- [ ] QR-Fehlerkorrekturstufe wählbar (L/M/Q/H)
- [ ] Verlauf der zuletzt erzeugten Codes (lokal gespeichert)
- [ ] Favoriten / gespeicherte Vorlagen (z. B. eigenes WLAN)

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
- [ ] Startseite paulflacko.github.io verlinkt alle Tools
- [ ] Mehrsprachigkeit (DE/EN)
- [ ] Teilen-Funktion (Web Share API)

---

## Änderungsprotokoll
- 2026-12-10: Roadmap angelegt.
