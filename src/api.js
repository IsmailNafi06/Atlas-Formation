import axios from 'axios'
import { hash, compare } from 'bcryptjs'

// JSON Server expose les collections de db.json. Les contrôles ci-dessous sont
// destinés à une démonstration locale. L’API elle-même est ouverte.
export const api = axios.create({ baseURL: '/api', timeout: 10000 })
export async function lireBase() {
  return (await api.get('/db')).data
}
const trouver = (liste, id) => liste.find((x) => x.id === id)
function verifier(ok, message = 'Vérifiez les champs du formulaire.') {
  if (!ok) throw new Error(message)
}
function texte(valeur, max = 150) {
  const t = valeur?.trim()
  verifier(t && t.length <= max, 'Renseignez les champs obligatoires (maximum ' + max + ' caractères).')
  return t
}
const nombre = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
async function ajouter(table, donnees) {
  const { data } = await api.post('/' + table, { ...donnees, id: crypto.randomUUID() })
  return data
}
async function modifier(table, id, donnees) {
  const { data } = await api.patch('/' + table + '/' + id, donnees)
  return data
}
export function publie(db, m) {
  const u = trouver(db.users, m?.teacher)
  return !!(m?.status === 'approved' && u?.enabled && u.status === 'approved')
}

function places(db, lesson, mode, student) {
  const s = trouver(db.sessions, lesson)
  verifier(
    s && s.ends > Date.now() && publie(db, trouver(db.modules, s.module_id)),
    'Séance indisponible.',
  )
  verifier(
    ['remote', 'onsite'].includes(mode) && (s.mode === 'both' || s.mode === mode),
    'Mode de participation indisponible.',
  )
  const liste = db.bookings.filter((b) => b.lesson === lesson)
  verifier(!liste.some((b) => b.student === student), 'Vous êtes déjà inscrit à cette séance.')
  verifier(liste.length < s.capacity, 'Séance complète.')
}
function specialites(db, ids) {
  verifier(
    ids?.length && ids.every((id) => trouver(db.domains, id)?.parent),
    'Choisissez au moins une spécialité.',
  )
  return ids
}
async function inscription(db, b) {
  const email = texte(b.email).toLowerCase(),
    phone = texte(b.phone, 25)
  verifier(!db.users.some((u) => u.email === email), 'Cette adresse existe déjà. Connectez-vous.')
  verifier(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && /^\+?[0-9 ]{8,20}$/.test(phone),
    'E-mail ou téléphone invalide.',
  )
  verifier(b.password?.length >= 8, 'Choisissez un mot de passe de 8 caractères minimum.')
  const prof = b.role === 'teacher'
  const compte = {
    name: texte(b.first, 45) + ' ' + texte(b.last, 45),
    email,
    phone,
    enabled: 1,
    role: prof ? 'teacher' : 'student',
    status: prof ? 'pending' : 'approved',
    specialties: [],
  }
  if (prof) {
    verifier(b.photo?.startsWith('data:image/'), 'Ajoutez une photo de profil.')
    compte.photo = b.photo
    compte.qualifications = texte(b.qualifications, 1000)
    compte.experience = texte(b.experience, 1500)
    compte.specialties = specialites(db, b.specialties)
  } else if (b.lesson) places(db, b.lesson, b.mode)
  compte.password_hash = await hash(b.password, 10)
  const u = await ajouter('users', compte)
  if (!prof && b.lesson)
    await ajouter('bookings', { student: u.id, lesson: b.lesson, mode: b.mode, attended: 0 })
  return { userId: u.id }
}
function decision(b) {
  verifier(['approved', 'refused'].includes(b.status))
  return { status: b.status, reason: b.status === 'refused' ? texte(b.reason, 500) : '' }
}

function administration(action, db, b) {
  if (action === 'gererCompte') {
    const u = trouver(db.users, b.id)
    verifier(u && u.role !== 'admin', 'Compte invalide.')
    return modifier(
      'users',
      u.id,
      typeof b.enabled === 'boolean' ? { enabled: Number(b.enabled) } : decision(b),
    )
  }
  if (action === 'deciderModule') {
    const m = trouver(db.modules, b.id)
    verifier(
      m?.status === 'pending' && m.revision === b.revision,
      'Cette version a changé. Rouvrez le module.',
    )
    return modifier('modules', m.id, decision(b))
  }
  if (action === 'supprimerDomaine') {
    const utilise =
      db.domains.some((d) => d.parent === b.id) ||
      db.modules.some((m) => m.domain === b.id) ||
      db.users.some((u) => u.specialties.includes(b.id))
    verifier(!utilise, 'Ce domaine contient des sous-domaines ou est utilisé.')
    return api.delete('/domains/' + b.id)
  }
  if (action === 'domaine') {
    const name = texte(b.name, 100),
      parent = b.parent || null
    verifier(
      !db.domains.some(
        (d) => d.id !== b.id && d.parent === parent && d.name.toLowerCase() === name.toLowerCase(),
      ),
      'Domaine déjà présent.',
    )
    return b.id ? modifier('domains', b.id, { name }) : ajouter('domains', { name, parent })
  }
  throw Error('Action inconnue.')
}

function moduleCours(db, u, b) {
  verifier(u.specialties.includes(b.domain), 'Choisissez une de vos spécialités.')
  const chapitreValide = (c) =>
    texte(c.title) &&
    c.items.length &&
    c.items.every((i) => texte(i.title) && nombre(i.minutes, 1, 1440))
  verifier(
    b.chapters.length && b.chapters.every(chapitreValide),
    'Chaque élément doit avoir un titre et une durée positive.',
  )
  const lignes = {
    title: texte(b.title),
    description: texte(b.description, 2000),
    domain: b.domain,
    teacher: u.id,
    chapters: b.chapters,
    reason: '',
    status: 'pending',
  }
  if (!b.id) return ajouter('modules', { ...lignes, revision: 1 })
  const m = trouver(db.modules, b.id)
  verifier(
    m?.teacher === u.id && m.revision === b.revision,
    'Ce module a changé ou appartient à un autre formateur.',
  )
  const ids = b.chapters.flatMap((c) => c.items.map((i) => i.id))
  verifier(
    db.sessions
      .filter((s) => s.module_id === m.id)
      .every((s) => s.topics.every((id) => ids.includes(id))),
    'Un élément est déjà utilisé par une séance.',
  )
  return modifier('modules', b.id, { ...lignes, revision: m.revision + 1 })
}

function planifier(db, u, b) {
  const m = trouver(db.modules, b.module_id)
  verifier(m?.teacher === u.id && publie(db, m), 'Choisissez un module validé.')
  verifier(
    b.topics?.length && b.topics.every((id) => m.chapters.some((c) => trouver(c.items, id))),
    'Sélectionnez les éléments à aborder.',
  )
  verifier(
    b.starts >= Date.now() - 60000 && b.ends > b.starts && b.ends - b.starts <= 86400000,
    'Vérifiez les horaires de début et de fin.',
  )
  verifier(
    nombre(b.capacity, 1, 10000) && nombre(b.price, 0, 1000000),
    'Tarif ou nombre de places incorrect.',
  )
  const { module_id, topics, starts, ends, price, capacity, mode } = b
  verifier(['onsite', 'remote', 'both'].includes(mode))
  const location = mode === 'remote' ? '' : texte(b.location, 180)
  const link = mode === 'onsite' ? '' : b.link?.trim() || ''
  verifier(!link || /^https?:\/\/[^\s]+$/i.test(link), 'Lien de visioconférence incorrect.')
  return ajouter('sessions', {
    module_id,
    topics,
    starts,
    ends,
    price,
    capacity,
    mode,
    location,
    link,
    quiz: [],
  })
}

function formateur(action, db, u, b) {
  if (action === 'specialites')
    return modifier('users', u.id, {
      specialties: specialites(db, b.specialties),
      ...(u.status === 'refused' ? { status: 'pending', reason: '' } : {}),
    })
  verifier(u.status === 'approved', 'Votre compte doit être validé.')
  if (action === 'module') return moduleCours(db, u, b)
  if (action === 'seance') return planifier(db, u, b)
  const s = trouver(db.sessions, b.lesson)
  verifier(s && trouver(db.modules, s.module_id)?.teacher === u.id, 'Séance inaccessible.')
  const inscrits = db.bookings.filter((r) => r.lesson === s.id)
  if (action === 'emarger') {
    const r = trouver(inscrits, b.id)
    verifier(
      r?.mode === 'onsite' && Date.now() >= s.starts,
      'Émargement en salle après le début du cours uniquement.',
    )
    return modifier('bookings', r.id, { attended: 1 })
  }
  if (action === 'qcm') {
    verifier(!db.attempts.some((a) => trouver(inscrits, a.booking)), 'Ce QCM a déjà reçu des réponses.')
    const quiz = b.quiz.map((q) => {
      const options = q.options.map((v) => texte(v, 300))
      verifier(
        options.length >= 2 &&
          new Set(options).size === options.length &&
          nombre(q.correct, 0, options.length - 1) &&
          nombre(q.points, 1, 100),
        'Vérifiez les réponses, la solution et les points.',
      )
      return { text: texte(q.text, 500), options, correct: q.correct, points: q.points }
    })
    verifier(quiz.length)
    return modifier('sessions', s.id, { quiz })
  }
  if (action === 'appel') {
    const launched = Date.now()
    verifier(
      s.mode !== 'onsite' && launched >= s.starts && launched < s.ends,
      'La séance à distance doit être en cours.',
    )
    verifier(
      !db.checks.some((c) => c.lesson === s.id && c.deadline > launched),
      'Un appel est déjà en cours.',
    )
    const replies = inscrits
      .filter((r) => r.mode === 'remote')
      .map((r) => ({ booking: r.id, confirmed: null }))
    verifier(replies.length && nombre(b.seconds, 10, 180), 'Aucun inscrit à distance ou durée invalide.')
    return ajouter('checks', {
      lesson: s.id,
      launched,
      deadline: Math.min(s.ends, launched + b.seconds * 1000),
      replies,
    })
  }
  throw Error('Action inconnue.')
}

function apprenant(action, db, u, b) {
  if (action === 'reserver') {
    places(db, b.lesson, b.mode, u.id)
    return ajouter('bookings', { student: u.id, lesson: b.lesson, mode: b.mode, attended: 0 })
  }
  const appel = action === 'confirmer' ? trouver(db.checks, b.id) : null
  const s = trouver(db.sessions, appel?.lesson || b.lesson)
  const r = db.bookings.find((x) => x.lesson === s?.id && x.student === u.id)
  verifier(s && r, 'Inscription requise.')
  if (action === 'confirmer') {
    const reponse = appel?.replies.find((x) => x.booking === r.id)
    verifier(
      reponse && !reponse.confirmed && Date.now() < appel.deadline,
      'Délai dépassé ou présence déjà confirmée.',
    )
    reponse.confirmed = Date.now()
    return modifier('checks', appel.id, { replies: appel.replies })
  }
  if (action === 'avis') {
    verifier(
      s.ends <= Date.now() && present(db, r),
      'Seuls les participants à une séance terminée peuvent donner un avis.',
    )
    verifier(!db.reviews.some((a) => a.booking === r.id), 'Avis déjà envoyé.')
    verifier(nombre(b.stars, 1, 5), 'Choisissez une note entre 1 et 5.')
    return ajouter('reviews', { booking: r.id, stars: b.stars, note: b.note.trim().slice(0, 1000) })
  }
  if (action === 'repondre') {
    verifier(s.starts <= Date.now() && s.quiz.length, 'QCM indisponible.')
    verifier(!db.attempts.some((a) => a.booking === r.id), 'QCM déjà rendu.')
    let score = 0,
      total = 0
    s.quiz.forEach((q, i) => {
      verifier(nombre(b.answers[i], 0, q.options.length - 1), 'Complétez toutes les réponses.')
      total += q.points
      if (q.correct === b.answers[i]) score += q.points
    })
    return ajouter('attempts', { booking: r.id, answers: b.answers, score, total })
  }
  throw Error('Action inconnue.')
}
export function present(db, r) {
  return Boolean(
    r.attended || db.checks.some((c) => c.replies.some((x) => x.booking === r.id && x.confirmed)),
  )
}

// Chaque onglet relit les données au moment d’écrire. Le verrou évite les
// réservations concurrentes entre les onglets d’un même navigateur.
export async function agir(action, b = {}, userId) {
  async function executer() {
    if (action === 'deconnexion') return { userId: null }
    const db = await lireBase()
    if (action === 'inscription') return inscription(db, b)
    if (action === 'connexion') {
      const u = db.users.find((x) => x.email === b.email?.trim().toLowerCase())
      verifier(u && (await compare(b.password || '', u.password_hash)), 'Identifiants incorrects.')
      verifier(u.enabled, 'Compte suspendu.')
      return { userId: u.id }
    }
    const u = trouver(db.users, userId)
    verifier(u?.enabled, 'Reconnectez-vous.')
    if (u.role === 'admin') return administration(action, db, b)
    if (u.role === 'teacher') return formateur(action, db, u, b)
    return apprenant(action, db, u, b)
  }
  return globalThis.navigator?.locks ? navigator.locks.request('atlas-ecriture', executer) : executer()
}
