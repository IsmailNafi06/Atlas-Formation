import React, { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Alert, Button, Input, Select, Radio, Drawer, Divider, DatePicker, InputNumber } from 'antd'
import {
  ArrowRight,
  Search,
  SlidersHorizontal,
  ArrowLeft,
  CalendarDays,
  Monitor,
  Clock3,
  GraduationCap,
} from 'lucide-react'
import {
  modes,
  options,
  choices,
  find,
  Field,
  Blank,
  Person,
  Program,
  Timings,
  useAtlas,
  time,
  date,
  duration,
} from './shared'
import { Academy, Cover } from './Art'

function Card({ s, m }) {
  const { domains, users, now } = useAtlas()
  return (
    <Link className="card" to={'/seance/' + s.id}>
      <Cover m={m} />
      <div className="ribbon">{s.starts <= now ? '● En cours' : find(domains, m.domain)?.name}</div>
      <div className="cardbody stack">
        <div>
          <h3>{m.title}</h3>
          <small>
            {find(users, m.teacher)?.name} · {find(domains, m.domain)?.name}
          </small>
        </div>
        <div className="details">
          <span>
            <CalendarDays />
            {date(s.starts, { day: 'numeric', month: 'short' })} à {time(s.starts)}
          </span>
          <span>
            <Clock3 />
            {duration((s.ends - s.starts) / 60000)}
          </span>
          <span>
            <Monitor />
            {modes[s.mode]}
          </span>
        </div>
        <div className="between price">
          <b>{s.price} DH</b>
          <span>
            {s.count >= s.capacity ? 'Complet' : 'Voir la séance'}
            <ArrowRight size={17} />
          </span>
        </div>
      </div>
    </Link>
  )
}
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
export function Catalog() {
  const { modules, sessions, domains, users, now } = useAtlas()
  const [q, setQ] = useState(''),
    [f, filter] = useState({}),
    [open, toggle] = useState(false)
  const set = (key, value) => filter({ ...f, [key]: value })
  const courses = sessions
    .filter((s) => {
      const m = find(modules, s.module_id)
      if (!m?.published || s.ends <= now) return false
      const d = find(domains, m.domain),
        t = find(users, m.teacher)
      return (
        (!f.domain || d?.parent === f.domain) &&
        (!f.sub || f.sub === m.domain) &&
        (!f.mode || s.mode === f.mode || s.mode === 'both') &&
        (!f.teacher || f.teacher === m.teacher) &&
        (f.max == null || s.price <= f.max) &&
        (f.min == null || s.price >= f.min) &&
        (!f.date || f.date.isSame(s.starts, 'day')) &&
        normalize(
          [
            m.title,
            m.description,
            t?.name,
            d?.name,
            find(domains, d?.parent)?.name,
            ...m.chapters.flatMap((c) => [c.title, ...c.items.map((i) => i.title)]),
          ].join(' '),
        ).includes(normalize(q.trim()))
      )
    })
    .sort((a, b) => Number(a.starts <= now) - Number(b.starts <= now) || a.starts - b.starts)
  const count = Object.values(f).filter((v) => v != null).length
  const reset = () => {
    filter({})
    setQ('')
  }
  const go = () => document.querySelector('#catalogue').scrollIntoView({ behavior: 'smooth' })
  const domain = (value) => filter({ ...f, domain: value, sub: undefined })
  return (
    <>
      <section className="hero">
        <div className="intro">
          <div className="eyebrow">
            <GraduationCap size={19} />
            Centre de formation · Casablanca
          </div>
          <h1>
            Apprenez aujourd’hui.
            <br />
            <em>Évoluez demain.</em>
          </h1>
          <p>Des ateliers pratiques en salle et à distance, animés par des professionnels.</p>
          <div className="search">
            <Search color="#75809a" />
            <Input
              variant="borderless"
              placeholder="React, Python, design…"
              value={q}
              allowClear
              onChange={(e) => setQ(e.target.value)}
              onPressEnter={go}
            />
            <Button type="primary" onClick={go}>
              Rechercher
            </Button>
          </div>
        </div>
        <Academy />
      </section>
      <section id="catalogue" className="stack">
        <div className="between">
          <h2>
            Prochaines séances <sup>{courses.length}</sup>
          </h2>
          <Button onClick={() => toggle(true)}>
            <SlidersHorizontal size={16} />
            Filtres {count ? ' (' + count + ')' : ''}
          </Button>
        </div>
        <div className="row wrap chips">
          <Button type={!f.domain ? 'primary' : 'default'} onClick={() => domain(undefined)}>
            Tous les domaines
          </Button>
          {domains
            .filter((d) => !d.parent)
            .map((d) => (
              <Button
                type={f.domain === d.id ? 'primary' : 'default'}
                key={d.id}
                onClick={() => domain(d.id)}
              >
                {d.name}
              </Button>
            ))}
          {(count > 0 || q) && (
            <Button type="link" onClick={reset}>
              Réinitialiser
            </Button>
          )}
        </div>
        <div className="cards">
          {courses.map((s) => (
            <Card key={s.id} s={s} m={find(modules, s.module_id)} />
          ))}
        </div>
        {!courses.length && <Blank>Aucune séance ne correspond à ces critères.</Blank>}
      </section>
      <Drawer open={open} onClose={() => toggle(false)} title="Filtrer les séances">
        <div className="stack">
          <Field label="Domaine">
            <Select
              allowClear
              placeholder="Tous"
              value={f.domain}
              onChange={domain}
              options={choices(domains.filter((d) => !d.parent))}
            />
          </Field>
          <Field label="Sous-domaine">
            <Select
              allowClear
              placeholder="Tous"
              value={f.sub}
              onChange={(v) => set('sub', v)}
              options={choices(domains.filter((d) => d.parent && (!f.domain || d.parent === f.domain)))}
            />
          </Field>
          <Field label="Formateur">
            <Select
              allowClear
              placeholder="Tous"
              value={f.teacher}
              onChange={(v) => set('teacher', v)}
              options={choices(
                users.filter((u) => modules.some((m) => m.teacher === u.id && m.published)),
              )}
            />
          </Field>
          <Field label="Mode de formation">
            <Select
              allowClear
              placeholder="Tous"
              value={f.mode}
              onChange={(v) => set('mode', v)}
              options={options({ ...modes, both: 'Hybride uniquement' })}
            />
          </Field>
          <Field label="Date">
            <DatePicker format="DD/MM/YYYY" value={f.date} onChange={(v) => set('date', v)} />
          </Field>
          <div className="two">
            {['min', 'max'].map((k) => (
              <Field key={k} label={'Prix ' + k + ' (DH)'}>
                <InputNumber min={0} value={f[k]} onChange={(v) => set(k, v)} />
              </Field>
            ))}
          </div>
          <Button
            type="primary"
            onClick={() => {
              toggle(false)
              go()
            }}
          >
            Afficher les séances ({courses.length})
          </Button>
          <Button onClick={reset}>Réinitialiser</Button>
        </div>
      </Drawer>
    </>
  )
}
function Mode({ s, value, onChange }) {
  return (
    <Field label="Mode de participation">
      <Radio.Group
        value={value}
        onChange={(e) => onChange(e.target.value)}
        options={options(modes).filter(
          (o) => o.value !== 'both' && (s.mode === 'both' || o.value === s.mode),
        )}
      />
    </Field>
  )
}
export function Detail() {
  const { id } = useParams(),
    { modules, users, sessions, me, send, now } = useAtlas(),
    nav = useNavigate()
  const s = find(sessions, id),
    m = find(modules, s?.module_id)
  const [mode, set] = useState(s?.mode === 'onsite' ? 'onsite' : 'remote')
  if (!s || !m)
    return (
      <Blank>
        Ce programme est indisponible pour le moment. <Link to="/">Revenir au catalogue</Link>
      </Blank>
    )
  const enrolled = s.records.some((b) => b.student === me?.id)
  async function enroll() {
    if (!me) return nav('/inscription?seance=' + id + '&mode=' + mode)
    if (await send('reserver', { lesson: id, mode }, 'Inscription confirmée')) nav('/espace')
  }
  return (
    <div className="stack">
      <Link to="/" className="row">
        <ArrowLeft size={16} />
        Catalogue
      </Link>
      <div className="split">
        <div className="stack">
          <section className="box stack">
            <h2>{m.title}</h2>
            <p>{m.description}</p>
            <Person user={find(users, m.teacher)} detail="Formateur" />
            <Divider />
            <Program module={m} selected={s.topics} />
          </section>
          <div className="box">
            <Program module={m} />
          </div>
        </div>
        <aside className="card sticky">
          <Cover m={m} />
          <div className="cardbody stack">
            <h2>{s.price} DH</h2>
            <Timings s={s} />
            {s.location && <p>{s.location}</p>}
            {enrolled ? (
              <Link to="/espace">
                <Button block type="primary">
                  Accéder à mon espace
                </Button>
              </Link>
            ) : (
              (!me || me.role === 'student') &&
              m.published &&
              s.ends > now && (
                <>
                  <Mode s={s} value={mode} onChange={set} />
                  <Button block type="primary" disabled={s.count >= s.capacity} onClick={enroll}>
                    {s.count >= s.capacity ? 'Séance complète' : 'S’inscrire à la séance'}
                  </Button>
                </>
              )
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
export function Specialties({ value, onChange }) {
  const { domains } = useAtlas()
  return (
    <Field wide label="Domaines et spécialités">
      <Select
        mode="multiple"
        placeholder="Sélectionnez vos spécialités"
        value={value}
        onChange={onChange}
        options={domains
          .filter((d) => !d.parent)
          .map((d) => ({ label: d.name, options: choices(domains.filter((s) => s.parent === d.id)) }))}
      />
    </Field>
  )
}
export function Auth({ page }) {
  const { send, toast, demo, sessions } = useAtlas(),
    [params] = useSearchParams(),
    nav = useNavigate()
  const login = page === 'connexion',
    teacher = page.endsWith('formateur'),
    s = find(sessions, params.get('seance'))
  const [b, set] = useState({
      role: teacher ? 'teacher' : 'student',
      lesson: s?.id,
      mode: params.get('mode') || 'remote',
    }),
    [busy, wait] = useState(false)
  const field = (k, label, type = 'text') => (
    <Field label={label}>
      <Input
        type={type}
        required
        value={b[k] || ''}
        onChange={(e) => set({ ...b, [k]: e.target.value })}
      />
    </Field>
  )
  async function submit(values) {
    wait(true)
    const r = await send(
      login ? 'connexion' : 'inscription',
      values,
      login ? 'Bienvenue sur Atlas' : s ? 'Inscription confirmée' : 'Compte créé',
    )
    wait(false)
    if (r) nav(login && s ? '/seance/' + s.id : '/espace')
  }
  async function photo(e) {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 510000) {
      e.target.value = ''
      set({ ...b, photo: null })
      return toast.error('Choisissez une photo de moins de 500 Ko.')
    }
    const reader = new FileReader()
    reader.onload = () => set((old) => ({ ...old, photo: reader.result }))
    reader.readAsDataURL(file)
  }
  return (
    <form
      className={'box stack auth ' + (login ? 'short' : '')}
      onSubmit={(e) => {
        e.preventDefault()
        submit(b)
      }}
    >
      <h2>{login ? 'Connexion' : teacher ? 'Devenir formateur' : 'Créer mon compte'}</h2>
      {s && <Alert message={s.title + ' · ' + date(s.starts) + ' · ' + s.price + ' DH'} />}
      {!login && (
        <div className="two">
          {field('first', 'Prénom')}
          {field('last', 'Nom')}
          {field('phone', 'Téléphone', 'tel')}
          {s && <Mode s={s} value={b.mode} onChange={(mode) => set({ ...b, mode })} />}
        </div>
      )}
      {field('email', 'Adresse e-mail', 'email')}
      <Field label={login ? 'Mot de passe' : 'Mot de passe (8 caractères minimum)'}>
        <Input.Password
          required
          value={b.password || ''}
          onChange={(e) => set({ ...b, password: e.target.value })}
        />
      </Field>
      {teacher && (
        <>
          <Field label="Photo de profil · JPG, PNG ou WebP (500 Ko max.)">
            <input type="file" accept="image/jpeg,image/png,image/webp" required onChange={photo} />
          </Field>
          {field('qualifications', 'Qualifications')}
          {field('experience', 'Expériences professionnelles')}
          <Specialties value={b.specialties} onChange={(specialties) => set({ ...b, specialties })} />
          <small>Un administrateur doit valider votre profil avant votre première publication.</small>
        </>
      )}
      <Button block type="primary" htmlType="submit" loading={busy}>
        {login ? 'Se connecter' : s ? 'Créer mon compte et réserver' : 'Créer mon compte'}
      </Button>
      <Link to={(login ? '/inscription' : '/connexion') + window.location.search}>
        {login ? 'Créer un compte apprenant' : 'Déjà inscrit ? Se connecter'}
      </Link>
      {!teacher && !s && <Link to="/inscription/formateur">Devenir formateur</Link>}
      {login && demo && (
        <>
          <Divider>Accès de démonstration</Divider>
          <div className="row wrap">
            {[
              ['admin', 'Administrateur'],
              ['formateur', 'Formateur'],
              ['apprenant', 'Apprenant'],
            ].map(([key, name]) => (
              <Button
                disabled={busy}
                key={key}
                onClick={() => submit({ email: key + '@atlas.ma', password: 'Atlas2027!' })}
              >
                {name}
              </Button>
            ))}
          </div>
          <small>Ouvrez un onglet par rôle pour tester l’appel en direct.</small>
        </>
      )}
    </form>
  )
}
