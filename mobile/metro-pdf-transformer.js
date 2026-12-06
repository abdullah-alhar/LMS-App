const { readFileSync } = require('node:fs');
const path = require('node:path');

const expoDir = path.dirname(require.resolve('expo/package.json'));
const upstream = require(require.resolve('@expo/metro-config/babel-transformer', { paths: [expoDir] }));
const runtime = path.join(__dirname, 'src/features/documents/pdfRuntime.js');
const { version } = require('pdfjs-dist/package.json');

module.exports.getCacheKey = (options) => `${upstream.getCacheKey(options)}:pdfjs-${version}`;
module.exports.isDefaultConfig = upstream.isDefaultConfig;

module.exports.transform = (args) => {
  if (path.resolve(__dirname, args.filename) !== runtime) return upstream.transform(args);

  // Embed the renderer as browser code so Metro never evaluates it as React Native code.
  const source = (file) => JSON.stringify(readFileSync(require.resolve(`pdfjs-dist/legacy/build/${file}`), 'utf8'));
  return upstream.transform({
    ...args,
    src: `export const renderer = ${source('pdf.min.mjs')};
          export const worker = ${source('pdf.worker.min.mjs')};`,
  });
};
