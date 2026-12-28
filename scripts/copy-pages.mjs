import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const buildDir = resolve(root, 'dist');
const pagesDir = resolve(root, 'docs');

rmSync(pagesDir, { recursive: true, force: true });
mkdirSync(pagesDir, { recursive: true });
cpSync(buildDir, pagesDir, { recursive: true });
writeFileSync(resolve(pagesDir, '.nojekyll'), '');
console.log('GitHub Pages files staged in docs/.');
