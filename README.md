# Codes

QR-Codes und Barcodes erzeugen (und später scannen): QR mit Vorlagen für WLAN, Visitenkarte, GiroCode u. v. m., dazu EAN, Code 128, Data Matrix, Aztec, PDF417 und weitere.

**Läuft komplett im Browser** – als installierbare App (PWA) auch offline nutzbar. Eingaben und Dateien verlassen das Gerät nicht.

- Live: https://paulflacko.github.io/Codes/
- Planung: [ROADMAP.md](ROADMAP.md)

## Entwicklung

```bash
npm install
npm run dev      # lokaler Entwicklungsserver
npm test         # Tests
npm run build    # Produktions-Build nach dist/
```

Deployment: Jeder Push auf `main` wird per GitHub Actions auf GitHub Pages veröffentlicht.
