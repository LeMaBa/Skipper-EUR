import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const svgPath = join(__dirname, '../public/favicon.svg');
const publicDir = join(__dirname, '../public');

// Read and modify SVG to have proper dimensions for conversion
const svgContent = readFileSync(svgPath, 'utf8');

// Create a modified SVG with larger viewBox for better quality
const createSvg = (size) => {
  return svgContent
    .replace(/width="32"/, `width="${size}"`)
    .replace(/height="32"/, `height="${size}"`);
};

const sizes = [
  { name: 'pwa-192x192.png', size: 192 },
  { name: 'pwa-512x512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 }
];

async function generateIcons() {
  for (const { name, size } of sizes) {
    const modifiedSvg = createSvg(size);
    const outputPath = join(publicDir, name);

    await sharp(Buffer.from(modifiedSvg))
      .resize(size, size)
      .png()
      .toFile(outputPath);

    console.log(`Generated: ${name}`);
  }

  console.log('All PWA icons generated successfully!');
}

generateIcons().catch(console.error);
