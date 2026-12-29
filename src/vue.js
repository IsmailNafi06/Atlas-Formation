import { publie, present } from './api.js'

// Les données proviennent de la même Fake API. On construit la vue du rôle actif.
function profile({ password_hash, ...person }) {
  return person
}
export function vue(db, userId) {
  const { users, domains, modules: all, sessions: lessons, bookings, attempts, reviews, checks } = db
  const me = users.find((u) => u.id === userId && u.enabled)
  const admin = me?.role === 'admin',
    teacher = me?.role === 'teacher'
  const published = (m) => publie(db, m)
  const mine = (b) => b.student === me?.id
  const modules = all
    .filter((m) => admin || published(m) || me?.id === m.teacher)
    .map((m) => ({ ...m, chapters: m.chapters, published: published(m) }))
  const sessions = []
  const now = Date.now()
  for (const s of lessons) {
    const m = modules.find((m) => m.id === s.module_id)
    const owner = teacher && m?.teacher === me.id
    const list = bookings.filter((b) => b.lesson === s.id)
    const registration = list.find(mine)
    if (!admin && !owner && !registration && (!m || s.ends <= now)) continue
    const ratings = reviews.filter((r) => list.some((b) => b.id === r.booking))
    const visible = owner || admin ? list : list.filter(mine)
    const records = visible.map((b) => {
      const u = users.find((u) => u.id === b.student)
      const attempt = attempts.find((a) => a.booking === b.id)
      return {
        ...b,
        attended: present(db, b),
        name: u.name,
        email: u.email,
        phone: u.phone,
        attempt,
        review: ratings.find((r) => r.booking === b.id),
      }
    })
    const history = checks
      .filter((c) => c.lesson === s.id)
      .sort((a, b) => b.launched - a.launched)
      .map((c) => ({
        ...c,
        replies: c.replies.filter((r) => visible.some((b) => b.id === r.booking)),
      }))
      .filter((c) => owner || admin || c.replies.length)
    const quiz = s.quiz
    sessions.push({
      ...s,
      link: owner || admin || registration ? s.link : '',
      topics: s.topics,
      title: m?.title || 'Contenu en attente de validation',
      count: list.length,
      records,
      history,
      hasQuiz: !!quiz.length,
      quiz:
        owner || admin
          ? quiz
          : registration && now >= s.starts
            ? quiz.map(({ correct, ...q }) => q)
            : [],
      average: ratings.length ? ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length : 0,
      ratingCount: ratings.length,
    })
  }
  return {
    now,
    demo: true,
    me: me ? profile(me) : null,
    domains,
    modules,
    sessions: sessions.sort((a, b) => a.starts - b.starts),
    users: admin
      ? users.map(profile)
      : users
          .filter((u) => u.role === 'teacher' && u.enabled && u.status === 'approved')
          .map(({ id, name, photo, qualifications, experience }) => ({
            id,
            name,
            photo,
            qualifications,
            experience,
          })),
  }
}
