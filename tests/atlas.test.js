// Lancer avec npm test. La base de l'étudiant reste intacte.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test, after } from 'node:test'
import { agir, api, lireBase } from '../src/api.js'
import { vue } from '../src/vue.js'
process.argv.push('--demo')
const {
  default: { lancer },
} = await import('../demarrer.cjs')
const server = lancer(0)
await once(server, 'listening')
api.defaults.baseURL = 'http://127.0.0.1:' + server.address().port + '/api'
after(() => server.close())
const prof = (a, b) => agir(a, b, 'formateur')
const admin = (a, b) => agir(a, b, 'admin')
const etudiant = (a, b) => agir(a, b, 'apprenant')
const seance = async (id, user = 'apprenant') =>
  vue(await lireBase(), user).sessions.find((s) => s.id === id)

test('Connexion de démonstration et refus du mauvais mot de passe', async () => {
  const email = 'admin@atlas.ma'
  assert.equal((await agir('connexion', { email, password: 'Atlas2027!' })).userId, 'admin')
  await assert.rejects(agir('connexion', { email, password: 'faux' }), /Identifiants/)
})
test('Domaine, sous-domaine, renommage et suppression contrôlée', async () => {
  const d = await admin('domaine', { name: 'Langues' })
  const s = await admin('domaine', { name: 'Anglais', parent: d.id })
  await admin('domaine', { ...s, name: 'Anglais technique' })
  await assert.rejects(admin('supprimerDomaine', d))
  await admin('supprimerDomaine', s)
  await admin('supprimerDomaine', d)
})
test('Profil en attente, validation, suspension et réactivation', async () => {
  const { userId } = await agir('inscription', {
    first: 'Amal',
    last: 'Atlas',
    email: 'amal@example.org',
    phone: '0600000000',
    password: 'Exemple123',
    role: 'teacher',
    photo:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
    qualifications: 'Licence',
    experience: '3 ans',
    specialties: ['web'],
  })
  await assert.rejects(agir('module', {}, userId), /validé/)
  await admin('gererCompte', { id: userId, status: 'approved' })
  assert.equal(vue(await lireBase(), userId).me.status, 'approved')
  await admin('gererCompte', { id: userId, enabled: false })
  assert.equal(vue(await lireBase(), userId).me, null)
  await admin('gererCompte', { id: userId, enabled: true })
})
test('Refus motivé et nouvelle validation après modification', async () => {
  const m = await prof('module', {
    title: 'CSS',
    description: 'Feuilles de style',
    domain: 'web',
    chapters: [{ title: 'Bases', items: [{ id: 'a', title: 'Styles', minutes: 30 }] }],
  })
  const visible = async () => vue(await lireBase()).modules.some((x) => x.id === m.id)
  assert.equal(await visible(), false)
  await assert.rejects(admin('deciderModule', { ...m, status: 'refused' }))
  await admin('deciderModule', { ...m, status: 'refused', reason: 'Préciser les objectifs' })
  const nouveau = await prof('module', { ...m, description: 'Utiliser une grille CSS' })
  await admin('deciderModule', { ...nouveau, status: 'approved' })
  assert.equal(await visible(), true)
  await prof('module', { ...nouveau, title: 'CSS 2' })
  assert.equal(await visible(), false)
})
test('Planification, réservation, contrôle des places et des doublons', async () => {
  const cours = {
    module_id: 'react',
    topics: ['react1'],
    mode: 'remote',
    price: 80,
    capacity: 1,
    starts: Date.now() + 3600000,
    ends: Date.now() + 7200000,
  }
  await assert.rejects(prof('seance', { ...cours, topics: [] }))
  const s = await prof('seance', cours)
  const demande = { lesson: s.id, mode: 'remote' }
  await etudiant('reserver', demande)
  await assert.rejects(etudiant('reserver', demande), /déjà/)
  await assert.rejects(agir('reserver', demande, 'lina'), /complète/)
})
test('Création d’un compte avec réservation en salle, émargement', async () => {
  const { userId } = await agir('inscription', {
    first: 'Rim',
    last: 'Ouali',
    email: 'rim@example.org',
    phone: '0600000000',
    password: 'Exemple123',
    role: 'student',
    lesson: 'live',
    mode: 'onsite',
  })
  const [b] = (await seance('live', userId)).records
  await prof('emarger', { lesson: 'live', id: b.id })
  assert.equal((await seance('live', userId)).records[0].attended, true)
})
test('Appel, confirmation, non-réponse, délai et historique', async () => {
  const c = await prof('appel', { lesson: 'live', seconds: 30 })
  await etudiant('confirmer', { id: c.id })
  await assert.rejects(etudiant('confirmer', { id: c.id }), /dépassé/)
  await api.patch('/checks/' + c.id, { deadline: Date.now() - 1 })
  await assert.rejects(agir('confirmer', { id: c.id }, 'lina'), /dépassé/)
  const r = (await seance('live', 'formateur')).history[0].replies
  assert.equal(r.length, 2)
  assert.equal(r.filter((x) => x.confirmed).length, 1)
})
test('Création du QCM, correction pondérée et consultation des scores', async () => {
  const quiz = [
    { text: 'Choix 1', options: ['A', 'B'], correct: 1, points: 4 },
    { text: 'Choix 2', options: ['A', 'B'], correct: 0, points: 2 },
  ]
  await prof('qcm', { lesson: 'live', quiz })
  const r = await etudiant('repondre', { lesson: 'live', answers: [1, 1] })
  assert.equal(r.score, 4)
  assert.equal(r.total, 6)
  assert.equal(
    (await seance('live', 'formateur')).records.find((b) => b.student === 'apprenant').attempt.score,
    4,
  )
  await assert.rejects(etudiant('repondre', { lesson: 'live', answers: [1, 0] }))
})
test('Avis unique, après la séance, et moyenne exacte', async () => {
  const avis = { lesson: 'past', stars: 4, note: 'Utile' }
  await assert.rejects(etudiant('avis', { ...avis, lesson: 'live' }))
  await etudiant('avis', avis)
  await assert.rejects(etudiant('avis', avis))
  assert.equal((await seance('past')).average, 4.5)
})
