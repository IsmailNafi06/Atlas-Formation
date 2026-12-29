import React, { useState } from 'react'
import { Link, NavLink, useParams } from 'react-router-dom'
import { Alert, Button, Modal, Input, Popconfirm, Tag } from 'antd'
import {
  LayoutDashboard,
  Users,
  Library,
  Layers,
  CalendarDays,
  UserRound,
  Star,
  ClipboardCheck,
  History,
  Plus,
  Trash2,
  Pencil,
  BookOpen,
  Radio,
} from 'lucide-react'
import {
  useAtlas,
  roles,
  find,
  Person,
  Field,
  Status,
  Blank,
  Program,
  SessionRow,
  modes,
  phase,
} from './shared'
import Teacher from './Teacher'
import Student from './Student'

const menus = {
  admin: [
    ['users', 'Utilisateurs', Users],
    ['modules', 'Contenus', Library],
    ['domains', 'Domaines', Layers],
    ['enrollments', 'Inscriptions', CalendarDays],
  ],
  teacher: [
    ['modules', 'Mes modules', BookOpen],
    ['sessions', 'Mes séances', CalendarDays],
    ['results', 'Résultats des QCM', ClipboardCheck],
    ['presence', 'Présences', Radio],
    ['profile', 'Mes spécialités', UserRound],
  ],
  student: [
    ['sessions', 'Mes inscriptions', CalendarDays],
    ['results', 'Mes QCM', ClipboardCheck],
    ['reviews', 'Mes évaluations', Star],
    ['history', 'Historique', History],
  ],
}
export default function Dashboard() {
  const { me, sessions, modules, users, now } = useAtlas(),
    role = me.role
  const tab = useParams()['*'] || 'home',
    menu = [['home', 'Vue d’ensemble', LayoutDashboard], ...menus[role]]
  const mine = modules.filter((m) => m.teacher === me.id)
  const lessons = sessions.filter(
    (s) =>
      role === 'admin' ||
      (role === 'teacher' ? find(mine, s.module_id) : s.records.some((b) => b.student === me.id)),
  )
  const bookings = lessons.flatMap((s) => s.records),
    upcoming = lessons.filter((s) => s.ends > now),
    past = lessons.filter((s) => s.ends <= now).reverse()
  const pending = users.filter((u) => u.role === 'teacher' && u.status === 'pending'),
    waiting = modules.filter((m) => m.status === 'pending')
  const stats = {
    admin: [
      ['Formateurs à valider', pending.length, 'users'],
      ['Contenus à valider', waiting.length, 'modules'],
      ['Inscriptions', bookings.length, 'enrollments'],
      ['Utilisateurs', users.length, 'users'],
    ],
    teacher: [
      ['Modules', mine.length, 'modules'],
      ['Séances', lessons.length, 'sessions'],
      ['Inscriptions', bookings.length, 'sessions'],
      ['QCM rendus', bookings.filter((b) => b.attempt).length, 'results'],
    ],
    student: [
      ['Inscriptions', bookings.length, 'sessions'],
      ['À venir', upcoming.filter((s) => s.starts > now).length, 'sessions'],
      ['QCM rendus', bookings.filter((b) => b.attempt).length, 'results'],
      ['Avis déposés', bookings.filter((b) => b.review).length, 'reviews'],
    ],
  }[role]
  const props = { tab, mine, lessons, upcoming, past }
  return (
    <div className="workspace">
      <aside className="side box">
        <div className="eyebrow">Espace {roles[role]}</div>
        {menu.map(([key, name, Icon]) => (
          <NavLink key={key} end to={key === 'home' ? '/espace' : '/espace/' + key}>
            <Icon size={18} />
            {name}
          </NavLink>
        ))}
      </aside>
      <section className="stack content">
        <div className="between">
          <h2>
            {tab === 'home' ? 'Bonjour, ' + me.name.split(' ')[0] : menu.find((t) => t[0] === tab)?.[1]}
          </h2>
          {role === 'student' && (
            <Link to="/">
              <Button type="primary">Explorer le catalogue</Button>
            </Link>
          )}
        </div>
        {tab === 'home' && (
          <div className="stats">
            {stats.map(([title, n, key]) => (
              <Link key={title} to={'/espace/' + key}>
                <small>{title}</small>
                <strong>{n}</strong>
              </Link>
            ))}
          </div>
        )}
        {role === 'admin' ? (
          <Admin {...props} pending={pending} waiting={waiting} />
        ) : role === 'teacher' ? (
          <Teacher {...props} />
        ) : (
          <Student {...props} />
        )}
      </section>
    </div>
  )
}
function Admin({ tab, lessons, pending, waiting }) {
  const { users, modules, send, domains, now } = useAtlas()
  const [item, inspect] = useState(),
    [reason, write] = useState(''),
    [reject, toggle] = useState(false)
  const close = () => {
    inspect(null)
    write('')
    toggle(false)
  }
  async function decide(status) {
    const action = item.role ? 'gererCompte' : 'deciderModule'
    if (
      await send(
        action,
        { id: item.id, status, reason, revision: item.revision },
        status === 'approved' ? 'Validation enregistrée' : 'Refus enregistré',
      )
    )
      close()
  }
  const people = tab === 'home' ? pending : users
  const courses = tab === 'home' ? waiting : modules
  return (
    <>
      {tab === 'home' && (
        <div className="box row wrap">
          <b>Activité du centre</b>
          <span>{domains.filter((d) => !d.parent).length} domaines</span>
          <span>{modules.filter((m) => m.published).length} modules publiés</span>
          <span>{lessons.filter((s) => phase(s, now) === 'live').length} en cours</span>
          <span>{lessons.length} séances</span>
        </div>
      )}
      {['users', 'home'].includes(tab) && (
        <>
          <h3>{tab === 'home' ? 'Formateurs à valider' : 'Comptes du centre'}</h3>
          {!people.length && <Blank>Aucun formateur à valider.</Blank>}
          {people.map((u) => (
            <div className="box between" key={u.id}>
              <Person user={u} detail={roles[u.role] + ' · ' + u.email} />
              <div className="row wrap">
                {u.role === 'teacher' && <Status value={u.status} />}
                {!u.enabled && <Tag color="red">Suspendu</Tag>}
                <Button onClick={() => inspect(u)}>Profil</Button>
                {u.role !== 'admin' && (
                  <Popconfirm
                    title="Confirmer le changement d’accès ?"
                    onConfirm={() =>
                      send('gererCompte', { id: u.id, enabled: !u.enabled }, 'Compte mis à jour')
                    }
                  >
                    <Button danger={!!u.enabled}>{u.enabled ? 'Suspendre' : 'Réactiver'}</Button>
                  </Popconfirm>
                )}
              </div>
            </div>
          ))}
        </>
      )}
      {['modules', 'home'].includes(tab) && (
        <>
          <h3>{tab === 'home' ? 'Contenus à valider' : 'Tous les modules'}</h3>
          {!courses.length && <Blank>Aucun contenu à valider.</Blank>}
          {courses.map((m) => (
            <div key={m.id} className="box between">
              <div>
                <strong>{m.title}</strong>
                <small>
                  {find(users, m.teacher)?.name} · Version {m.revision}
                </small>
              </div>
              <div className="row">
                <Status value={m.status} />
                <Button onClick={() => inspect(m)}>Examiner</Button>
              </div>
            </div>
          ))}
        </>
      )}
      {tab === 'domains' && <Domains />}
      {tab === 'enrollments' && (
        <>
          {!lessons.length && <Blank />}
          {lessons.map((s) => (
            <SessionRow key={s.id} s={s}>
              <div className="stack wide">
                {s.records.map((b) => (
                  <Person
                    key={b.id}
                    user={b}
                    detail={b.email + ' · ' + b.phone + ' · ' + modes[b.mode]}
                  />
                ))}
                {!s.count && <small>Aucune inscription</small>}
              </div>
            </SessionRow>
          ))}
        </>
      )}
      {item && (
        <Modal
          open
          title={item.role ? 'Profil utilisateur' : item.title}
          onCancel={close}
          footer={null}
          width={650}
        >
          <div className="stack">
            {item.role ? (
              <>
                <Person user={item} detail={item.email + ' · ' + item.phone} />
                {item.role === 'teacher' && (
                  <>
                    <p>{item.qualifications}</p>
                    <p>{item.experience}</p>
                    <b>{item.specialties.map((id) => find(domains, id)?.name).join(' · ')}</b>
                  </>
                )}
              </>
            ) : (
              <>
                <p>{item.description}</p>
                <Program module={item} />
              </>
            )}
            {item.reason && <Alert type="warning" message={item.reason} />}
            {item.status === 'pending' && (
              <>
                {reject ? (
                  <>
                    <Field label="Motif du refus">
                      <Input.TextArea value={reason} onChange={(e) => write(e.target.value)} />
                    </Field>
                    <Button danger disabled={!reason.trim()} onClick={() => decide('refused')}>
                      Confirmer le refus
                    </Button>
                  </>
                ) : (
                  <div className="row">
                    <Button type="primary" onClick={() => decide('approved')}>
                      Valider
                    </Button>
                    <Button danger onClick={() => toggle(true)}>
                      Refuser
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
function Domains() {
  const { domains, send } = useAtlas()
  const [d, edit] = useState()
  const actions = (item) => (
    <div className="row">
      <Button aria-label="Renommer" onClick={() => edit(item)}>
        <Pencil size={15} />
      </Button>
      <Popconfirm
        title="Supprimer cet élément ?"
        onConfirm={() => send('supprimerDomaine', { id: item.id }, 'Élément supprimé')}
      >
        <Button aria-label="Supprimer" danger>
          <Trash2 size={15} />
        </Button>
      </Popconfirm>
    </div>
  )
  return (
    <>
      <div>
        <Button type="primary" onClick={() => edit({ name: '' })}>
          <Plus size={16} />
          Nouveau domaine
        </Button>
      </div>
      {domains
        .filter((p) => !p.parent)
        .map((p) => (
          <section className="box stack" key={p.id}>
            <div className="between">
              <h3>{p.name}</h3>
              {actions(p)}
            </div>
            {domains
              .filter((x) => x.parent === p.id)
              .map((x) => (
                <div className="between line" key={x.id}>
                  <b>{x.name}</b>
                  {actions(x)}
                </div>
              ))}
            <Button onClick={() => edit({ parent: p.id, name: '' })}>Ajouter un sous-domaine</Button>
          </section>
        ))}
      {d && (
        <Modal
          open
          title={d.parent ? 'Sous-domaine' : 'Domaine'}
          onCancel={() => edit(null)}
          okText="Enregistrer"
          onOk={async () => {
            if (await send('domaine', d, 'Domaine enregistré')) edit(null)
          }}
        >
          <Input value={d.name} onChange={(e) => edit({ ...d, name: e.target.value })} />
        </Modal>
      )}
    </>
  )
}
