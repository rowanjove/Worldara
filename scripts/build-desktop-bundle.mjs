import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

console.log('>>> [1/4] Building packages and exporting fresh static frontend...');
if (fs.existsSync('apps/web/out')) {
  fs.rmSync('apps/web/out', { recursive: true, force: true });
}
execSync('pnpm exec turbo run build --filter=!@worldara/web', { stdio: 'inherit' });
execSync('pnpm --filter @worldara/web build', {
  stdio: 'inherit',
  env: { ...process.env, NEXT_EXPORT: 'true' },
});
if (!fs.existsSync('apps/web/out/index.html')) {
  throw new Error('Fatal: apps/web/out/index.html was not generated! Export failed.');
}

console.log('>>> [2/4] Bundling API server with esbuild...');
execSync('pnpm dlx esbuild apps/api/src/server.ts --bundle --platform=node --target=node20 --outfile=apps/api/dist/standalone-server.js', { stdio: 'inherit' });

console.log('>>> [3/4] Generating Single Executable Application blob...');
execSync('node --experimental-sea-config apps/api/sea-config.json', { stdio: 'inherit' });

console.log('>>> [4/4] Creating Windows sidecar binary and injecting blob...');
fs.mkdirSync('src-tauri/bin', { recursive: true });
const targetBin = 'src-tauri/bin/worldara-server-x86_64-pc-windows-msvc.exe';
fs.copyFileSync(process.execPath, targetBin);
execSync(`pnpm dlx postject "${targetBin}" NODE_SEA_BLOB "apps/api/dist/sea-prep.blob" --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2`, { stdio: 'inherit' });

const releaseTarget = 'src-tauri/target/release/worldara-server.exe';
if (fs.existsSync(path.dirname(releaseTarget))) {
  try {
    fs.copyFileSync(targetBin, releaseTarget);
    console.log('>>> Also updated release binary at', releaseTarget);
  } catch (err) {
    console.warn('>>> Note: Could not overwrite running binary in target/release, skipping:', err.message);
  }
}

console.log('>>> Desktop backend & frontend preparation complete!');
