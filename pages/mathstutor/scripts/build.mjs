// Builds the production site into ./dist:
//  1. compiles + minifies Tailwind CSS,
//  2. inlines the CSS into index.html (removes the render-blocking request),
//  3. copies only the files the live site needs.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const r = (p) => join(root, p);

execSync('npx tailwindcss -i ./src/css/input.css -o ./src/css/output.css --minify', { cwd: root, stdio: 'inherit' });

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const css = readFileSync(r('src/css/output.css'), 'utf8').trim();
const linkTag = /<link rel="stylesheet" href="[^"]*src\/css\/output\.css">/;
for (const page of ['index.html', 'privacy/index.html']) {
  let html = readFileSync(r(page), 'utf8');
  if (!linkTag.test(html)) throw new Error(`${page}: output.css <link> not found`);
  html = html.replace(linkTag, () => `<style>${css}</style>`);
  mkdirSync(dirname(join(dist, page)), { recursive: true });
  writeFileSync(join(dist, page), html);
}

for (const f of ['googlefe310080afaa1009.html', 'sitemap.xml', 'robots.txt', '_headers', '_redirects']) {
  cpSync(r(f), join(dist, f));
}

// Source/master files that must not be deployed
const skip = new Set(['sl1.png']);
const keep = (src) => !skip.has(basename(src)) && !src.includes(':Zone.Identifier');
cpSync(r('src/img'), join(dist, 'src/img'), { recursive: true, filter: keep });
cpSync(r('src/fonts'), join(dist, 'src/fonts'), { recursive: true, filter: keep });

console.log(`dist ready — inline CSS ${(css.length / 1024).toFixed(1)} KB`);
