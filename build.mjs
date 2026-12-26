import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const source = join(root, 'ext');
const output = join(root, 'dist');
const files = ['app.html', 'app.js', 'bg.js', 'content.js', 'lib.js'];

const chromiumManifest = {
  manifest_version: 3,
  name: 'Post Photo Downloader',
  version: '1.0.0',
  description: 'Save the photos of one Facebook post you can view, as ZIP or PDF.',
  permissions: ['storage'],
  host_permissions: ['*://*.facebook.com/*', '*://*.fbcdn.net/*'],
  background: { service_worker: 'bg.js' },
  action: { default_title: 'Post Photo Downloader' },
  content_scripts: [{
    matches: ['*://*.facebook.com/*'],
    js: ['lib.js', 'content.js'],
    run_at: 'document_idle'
  }]
};

for (const target of ['chrome', 'edge']) {
  const directory = join(output, target);
  mkdirSync(directory, { recursive: true });
  for (const file of files) copyFileSync(join(source, file), join(directory, file));
  writeFileSync(join(directory, 'manifest.json'), `${JSON.stringify(chromiumManifest, null, 2)}\n`);
}

const firefoxDirectory = join(output, 'firefox');
mkdirSync(firefoxDirectory, { recursive: true });
for (const file of files) copyFileSync(join(source, file), join(firefoxDirectory, file));
copyFileSync(join(source, 'manifest.json'), join(firefoxDirectory, 'manifest.json'));

console.log('Built Chrome, Edge, and Firefox extensions in dist/.');
