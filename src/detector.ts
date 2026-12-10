// Barcode-Erkennung über zxing-wasm (Ponyfill der BarcodeDetector-API).
// Die WASM-Datei wird lokal mit ausgeliefert – kein CDN, nichts verlässt das Gerät.
import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

prepareZXingModule({
  overrides: {
    locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? new URL(wasmUrl, location.href).href : prefix + path),
  },
});

let detector: BarcodeDetector | null = null;

export async function getDetector(): Promise<BarcodeDetector> {
  if (!detector) {
    const formats = await BarcodeDetector.getSupportedFormats();
    detector = new BarcodeDetector({ formats: formats.filter((f) => f !== 'unknown') });
  }
  return detector;
}

export type Detection = { rawValue: string; format: string };

export async function detect(source: ImageBitmapSource): Promise<Detection[]> {
  const d = await getDetector();
  const found = await d.detect(source as never);
  return found.map((b) => ({ rawValue: b.rawValue, format: b.format }));
}
