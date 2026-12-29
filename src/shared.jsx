import React, { createContext, useContext } from 'react'
import { Button, Empty, Tag, Avatar } from 'antd'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays, Clock3, MapPin, Monitor, Users, Star } from 'lucide-react'
export const Context = createContext(null)
export const useAtlas = () => useContext(Context)
export const roles = { admin: 'Administrateur', teacher: 'Formateur', student: 'Apprenant' }
export const modes = { both: 'Présentiel ou à distance', onsite: 'Présentiel', remote: 'À distance' }
export const date = (ms, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(ms).toLocaleString('fr-FR', options)
export const time = (ms) => date(ms, { hour: '2-digit', minute: '2-digit' })
export const duration = (n) =>
  [Math.floor(n / 60) ? Math.floor(n / 60) + ' h' : '', n % 60 ? (n % 60) + ' min' : '']
    .filter(Boolean)
    .join(' ')
export const lengthOf = (items) => items.reduce((a, i) => a + Number(i.minutes || 0), 0)
export const options = (obj) => Object.entries(obj).map(([value, label]) => ({ value, label }))
export const choices = (rows) => rows.map((r) => ({ value: r.id, label: r.name || r.title }))
export const find = (rows, id) => rows.find((x) => x.id === id)
export function Field({ label, children, wide }) {
  return (
    <label className={wide ? 'field wide' : 'field'}>
      <span>{label}</span>
      {children}
    </label>
  )
}
export function Blank({ children = 'Aucun élément à afficher' }) {
  return (
    <div className="box">
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={children} />
    </div>
  )
}
export function Status({ value }) {
  const [color, text] = {
    approved: ['green', 'Validé'],
    pending: ['gold', 'À valider'],
    refused: ['red', 'Refusé'],
    live: ['green', 'En cours'],
    past: ['default', 'Terminée'],
    future: ['blue', 'À venir'],
  }[value]
  return <Tag color={color}>{text}</Tag>
}
export function Person({ user, detail }) {
  return (
    <div className="row">
      <Avatar
        size={40}
        src={user?.photo || undefined}
        style={{ background: '#e7ebff', color: '#344beb', fontWeight: 800 }}
      >
        {user?.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)}
      </Avatar>
      <div>
        <strong>{user?.name}</strong>
        {detail && <small>{detail}</small>}
      </div>
    </div>
  )
}
export function Program({ module: m, selected }) {
  const chapters = m.chapters
    .map((c) => ({ ...c, items: c.items.filter((i) => !selected || selected.includes(i.id)) }))
    .filter((c) => c.items.length)
  return (
    <div className="stack">
      <div className="between">
        <h3>{selected ? 'Programme de la séance' : 'Programme du module'}</h3>
        <b>{duration(lengthOf(chapters.flatMap((c) => c.items)))}</b>
      </div>
      {chapters.map((c, i) => (
        <div key={i} className="chapter">
          <div className="between">
            <b>{c.title}</b>
            <b>{duration(lengthOf(c.items))}</b>
          </div>
          {c.items.map((it) => (
            <div key={it.id} className="between">
              <span>{it.title}</span>
              <span>{it.minutes} min</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
export const phase = (s, now) => (s.ends <= now ? 'past' : s.starts <= now ? 'live' : 'future')
export function Timings({ s }) {
  return (
    <div className="details">
      <span>
        <CalendarDays />
        {date(s.starts)}
      </span>
      <span>
        <Clock3 />
        {time(s.starts)} – {time(s.ends)}
        {date(s.ends) !== date(s.starts) ? ' (+1 j)' : ''} · {duration((s.ends - s.starts) / 60000)}
      </span>
      <span>
        {s.mode === 'onsite' ? <MapPin /> : <Monitor />}
        {modes[s.mode]}
      </span>
      <span>
        <Users />
        {s.capacity - s.count} places sur {s.capacity}
      </span>
      {s.ratingCount > 0 && (
        <span>
          <Star />
          {s.average.toFixed(1).replace('.', ',')}/5 ({s.ratingCount} avis)
        </span>
      )}
    </div>
  )
}
export function SessionRow({ s, children }) {
  const { now } = useAtlas()
  return (
    <article className="box stack">
      <div className="between">
        <div className="row">
          <h3>{s.title}</h3>
          <Status value={phase(s, now)} />
        </div>
        <strong>{s.price} DH</strong>
      </div>
      <Timings s={s} />
      <div className="row wrap">
        {children}
        <Link to={'/seance/' + s.id}>
          <Button>
            Voir la séance <ArrowUpRight size={15} />
          </Button>
        </Link>
      </div>
    </article>
  )
}
