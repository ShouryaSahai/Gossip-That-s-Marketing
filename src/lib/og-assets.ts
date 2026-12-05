import { readFile } from 'node:fs/promises';
import path from 'node:path';

export interface OgFontSpec {
  name: string;
  data: Buffer;
  weight: 400 | 500 | 700 | 900;
  style: 'normal';
}

export interface OgAssetBundle {
  fonts: OgFontSpec[];
  wordmarkInkDataUrl: string;
  wordmarkCreamDataUrl: string;
  mascots: Record<string, string>;
}

let cachedBundle: Promise<OgAssetBundle> | null = null;

async function readDataUrl(absPath: string, mime: string): Promise<string> {
  const buf = await readFile(absPath);
  return `data:${mime};base64,${buf.toString('base64')}`;
}

async function loadBundle(): Promise<OgAssetBundle> {
  const root = process.cwd();
  const fontDir = path.join(root, 'src', 'assets', 'fonts');
  const jammieDir = path.join(root, 'public', 'jammie');
  const mascotDir = path.join(jammieDir, 'mascot');

  const [
    hankenReg,
    hankenBold,
    sofiaBlack,
    jetMono,
    wordmarkInkDataUrl,
    wordmarkCreamDataUrl,
    strawberryHappy,
    strawberryCelebrating,
    strawberryWink,
    marmaladeHappy,
    blackcurrantHappy,
  ] = await Promise.all([
    readFile(path.join(fontDir, 'HankenGrotesk-Regular.ttf')),
    readFile(path.join(fontDir, 'HankenGrotesk-Bold.ttf')),
    readFile(path.join(fontDir, 'SofiaSansExtraCondensed-Black.ttf')),
    readFile(path.join(fontDir, 'JetBrainsMono-Medium.ttf')),
    readDataUrl(path.join(jammieDir, 'wordmark-short-ink.png'), 'image/png'),
    readDataUrl(path.join(jammieDir, 'wordmark-short-cream.png'), 'image/png'),
    readDataUrl(path.join(mascotDir, 'strawberry-happy.png'), 'image/png'),
    readDataUrl(path.join(mascotDir, 'strawberry-celebrating.png'), 'image/png'),
    readDataUrl(path.join(mascotDir, 'strawberry-wink.png'), 'image/png'),
    readDataUrl(path.join(mascotDir, 'marmalade-happy.png'), 'image/png'),
    readDataUrl(path.join(mascotDir, 'blackcurrant-happy.png'), 'image/png'),
  ]);

  return {
    fonts: [
      { name: 'Hanken Grotesk', data: hankenReg, weight: 400, style: 'normal' },
      { name: 'Hanken Grotesk', data: hankenBold, weight: 700, style: 'normal' },
      { name: 'Sofia Sans Extra Condensed', data: sofiaBlack, weight: 900, style: 'normal' },
      { name: 'JetBrains Mono', data: jetMono, weight: 500, style: 'normal' },
    ],
    wordmarkInkDataUrl,
    wordmarkCreamDataUrl,
    mascots: {
      '/jammie/mascot/strawberry-happy.png': strawberryHappy,
      '/jammie/mascot/strawberry-celebrating.png': strawberryCelebrating,
      '/jammie/mascot/strawberry-wink.png': strawberryWink,
      '/jammie/mascot/marmalade-happy.png': marmaladeHappy,
      '/jammie/mascot/blackcurrant-happy.png': blackcurrantHappy,
    },
  };
}

export function getOgAssets(): Promise<OgAssetBundle> {
  if (!cachedBundle) {
    cachedBundle = loadBundle().catch((err) => {
      cachedBundle = null;
      throw err;
    });
  }
  return cachedBundle;
}
