// Projet React • Ismail Nafi et Ayman Allalou
// Lance JSON Server sur ce PC et sert les fichiers React déjà compilés.
const fs = require('node:fs')
const path = require('node:path')
process.chdir(__dirname)
const jsonServer = fs.existsSync('node_modules/json-server')
  ? require('json-server')
  : require('./scripts/json-server.min.cjs')
const demo = process.argv.includes('--demo')

// Une nouvelle copie reçoit des séances relatives à la date du premier lancement.
function exemples() {
  const data = JSON.parse(fs.readFileSync('exemples.json', 'utf8'))
  const now = Math.floor(Date.now() / 60000) * 60000
  const day = new Date(now)
  day.setHours(10, 0, 0, 0)
  data.sessions.forEach((s, index) => {
    s.starts = day.getTime() + (index + 1) * 86400000
    if (s.id === 'live') s.starts = now - 15 * 60000
    if (s.id === 'past') s.starts = day.getTime() - 86400000
    s.ends = s.starts + 90 * 60000
  })
  return data
}
function lancer(port = 3001) {
  if (!demo && !fs.existsSync('db.json'))
    fs.writeFileSync('db.json', JSON.stringify(exemples(), null, 2))
  const app = jsonServer.create()
  app.use(jsonServer.defaults({ static: 'dist', logger: false, noCors: true }))
  app.use('/api', jsonServer.router(demo ? exemples() : 'db.json'))
  app.get('*', (req, res) => res.sendFile(path.resolve('dist/index.html')))
  const serveur = app.listen(port, '127.0.0.1', () => {
    console.log('Atlas Formation | ' + (demo ? 'Démo temporaire' : 'Base locale db.json'))
    console.log('Ouvrir http://127.0.0.1:' + serveur.address().port + '   •   Arrêt : Ctrl+C')
  })
  serveur.on('error', (err) => {
    if (err.code === 'EADDRINUSE')
      console.error('Port occupé. Fermez le premier serveur Atlas avec Ctrl+C puis réessayez.')
    else console.error(err.message)
    process.exitCode = 1
  })
  return serveur
}
if (require.main === module) lancer(Number(process.env.PORT || 3001))
module.exports = { lancer, exemples }
