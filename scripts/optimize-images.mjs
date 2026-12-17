import { readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const groups = [
  { dir: 'public/images/machines', width: 1100, quality: 78 },
  { dir: 'public/images/site', width: 1600, quality: 78 },
];

for (const group of groups) {
  const files = (await readdir(group.dir)).filter((file) => file.endsWith('.jpg'));
  for (const file of files) {
    const input = path.join(group.dir, file);
    const output = input.replace(/\.jpg$/, '.webp');
    await sharp(input).resize({ width: group.width, withoutEnlargement: true }).webp({ quality: group.quality }).toFile(output);
    await unlink(input);
    const info = await stat(output);
    console.log(`${output}  ${(info.size / 1024).toFixed(0)} KB`);
  }
}
