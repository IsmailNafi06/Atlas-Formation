// Cette copie locale de JSON Server évite le téléchargement npm pour la démonstration.
require('esbuild').buildSync({
  entryPoints: [require.resolve('json-server')],
  bundle: true,
  platform: 'node',
  target: 'node18',
  outfile: 'scripts/json-server.min.cjs',
  format: 'cjs',
  minify: true,
  legalComments: 'eof',
})
const fs = require('node:fs')
const path = require('node:path')
const assets = path.resolve(path.dirname(require.resolve('errorhandler')), 'public')
fs.cpSync(assets, 'scripts/public', { recursive: true })
