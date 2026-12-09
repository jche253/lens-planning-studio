import {execSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
if (Number(process.versions.node.split('.')[0]) < 24) {
  console.error('Install Node.js 24 LTS from https://nodejs.org/ and try again.');
  process.exit(1);
}

// Reuse pnpm when available. Stock Node installations can run it through npx.
let installer = 'npx --yes pnpm@11.25.0';
try {
  const version = execSync('pnpm --version', {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']});
  if (version.startsWith('11.')) installer = 'pnpm';
} catch {
  // pnpm is optional.
}

try {
  execSync(installer + ' install --frozen-lockfile', {stdio: 'inherit'});
  await import('./build-extension.mjs');
  console.log('Open chrome://extensions, enable Developer mode and select Load unpacked.');
  console.log(fileURLToPath(new URL('../extension/barrett/', import.meta.url)));
} catch (error) {
  console.error('Barrett build failed. ' + error.message);
  process.exitCode = 1;
}
