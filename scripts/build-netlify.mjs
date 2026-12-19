import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

// 只把真正要对外提供的静态文件复制到 dist；functions、edge-functions、依赖都不进发布目录
const OUT = 'dist';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

function copy(src, dest) {
  const st = statSync(src);
  if (st.isDirectory()) {
    mkdirSync(dest, { recursive: true });
    for (const name of readdirSync(src)) copy(join(src, name), join(dest, name));
  } else {
    mkdirSync(join(dest, '..'), { recursive: true });
    copyFileSync(src, dest);
  }
}

for (const file of ['index.html', 'manifest.json', 'icon.png', 'icon-full.png', 'bupt-emblem.png', 'cet-words.js', 'wts.js']) {
  copy(file, join(OUT, file));
}
for (const dir of ['photos', 'kg', 'vendor', 'lectures']) {
  copy(dir, join(OUT, dir));
}
console.log('netlify static build ready -> dist/');
