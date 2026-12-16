'use strict';

// Copies the built design system files the site needs from the npm package to
// src/dist, so Jekyll can publish them. src/dist is not committed.

const fs = require('fs');
const path = require('path');

const FILES = [
  'nhsw.min.css',
  'nhsw-behaviours.min.js',
  'assets/nhsw-logo.svg',
  'assets/dhcw-icon.svg',
];

const root = path.join(__dirname, '..');
const from = path.join(root, 'node_modules/dhcw-design-system/dist');
const to = path.join(root, 'src/dist');

if (!fs.existsSync(from)) {
  console.error('The design system is not installed. Run "npm install" first.');
  process.exit(1);
}

for (const file of FILES) {
  fs.mkdirSync(path.dirname(path.join(to, file)), { recursive: true });
  fs.copyFileSync(path.join(from, file), path.join(to, file));
}

console.log(`Copied ${FILES.length} design system files to src/dist`);
