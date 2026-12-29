import React, { useState } from 'react'
import { Button, Select, Input, InputNumber, Radio, Checkbox, Modal, Alert } from 'antd'
import { Plus, Trash2 } from 'lucide-react'
import { useAtlas, Field, choices, options, modes, duration, lengthOf, find } from './shared'
const element = () => ({ id: crypto.randomUUID(), title: '', minutes: 30 })
const chapter = () => ({ title: '', items: [element()] })
function change(array, index, value) {
  return array.map((x, i) => (i === index ? value : x))
}
function Remove({ onClick }) {
  return (
    <Button aria-label="Retirer" danger onClick={onClick}>
      <Trash2 size={16} />
    </Button>
  )
}
export function ModuleEditor({ initial, close }) {
  const { me, send, domains } = useAtlas()
  const [m, set] = useState(
    () => initial || { title: '', description: '', domain: me.specialties[0], chapters: [chapter()] },
  )
  const update = (k, v) => set({ ...m, [k]: v })
  const chapters = m.chapters
  const edit = (i, c) => update('chapters', change(chapters, i, c))
  return (
    <Modal
      open
      width={780}
      title={m.id ? 'Modifier le module' : 'Nouveau module'}
      onCancel={close}
      okText="Soumettre pour validation"
      onOk={async () => {
        if (await send('module', m, 'Programme envoyé à l’administration')) close()
      }}
    >
      <div className="stack">
        {m.status === 'approved' && (
          <Alert
            type="warning"
            message="La modification suspend la publication jusqu’à la prochaine validation."
          />
        )}
        <div className="two">
          <Field label="Titre">
            <Input value={m.title} onChange={(e) => update('title', e.target.value)} />
          </Field>
          <Field label="Spécialité">
            <Select
              value={m.domain}
              options={choices(domains.filter((d) => me.specialties.includes(d.id)))}
              onChange={(v) => update('domain', v)}
            />
          </Field>
        </div>
        <Field label="Objectif pédagogique">
          <Input.TextArea
            value={m.description}
            onChange={(e) => update('description', e.target.value)}
          />
        </Field>
        {chapters.map((c, i) => {
          const items = (a) => edit(i, { ...c, items: a })
          return (
            <div className="box stack" key={i}>
              <div className="between">
                <b>
                  Chapitre {i + 1} · {duration(lengthOf(c.items)) || '0 min'}
                </b>
                {chapters.length > 1 && (
                  <Remove
                    onClick={() =>
                      update(
                        'chapters',
                        chapters.filter((x) => x !== c),
                      )
                    }
                  />
                )}
              </div>
              <Input
                placeholder="Titre du chapitre"
                value={c.title}
                onChange={(e) => edit(i, { ...c, title: e.target.value })}
              />
              {c.items.map((it, j) => (
                <div key={it.id} className="row">
                  <Input
                    placeholder="Élément pédagogique"
                    value={it.title}
                    onChange={(e) => items(change(c.items, j, { ...it, title: e.target.value }))}
                  />
                  <InputNumber
                    min={1}
                    max={1440}
                    addonAfter="min"
                    value={it.minutes}
                    onChange={(minutes) => items(change(c.items, j, { ...it, minutes }))}
                  />
                  {c.items.length > 1 && (
                    <Remove onClick={() => items(c.items.filter((x) => x !== it))} />
                  )}
                </div>
              ))}
              <Button onClick={() => items([...c.items, element()])}>Ajouter un élément</Button>
            </div>
          )
        })}
        <div className="between">
          <Button onClick={() => update('chapters', [...chapters, chapter()])}>
            Ajouter un chapitre
          </Button>
          <b>Durée totale · {duration(lengthOf(chapters.flatMap((c) => c.items)))}</b>
        </div>
      </div>
    </Modal>
  )
}
function localDate(ms) {
  const d = new Date(ms)
  return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export function Schedule({ mine, initial, close }) {
  const { send, now } = useAtlas()
  const [b, set] = useState({
    module_id: initial?.id,
    topics: [],
    start: localDate(now + 3600000),
    end: localDate(now + 9000000),
    mode: 'both',
    capacity: 16,
    price: 250,
    location: '',
    link: '',
  })
  const update = (k, v) => set({ ...b, [k]: v })
  const m = find(mine, b.module_id),
    starts = Date.parse(b.start),
    ends = Date.parse(b.end)
  const input = (k, label, type = 'text') => (
    <Field label={label}>
      <Input type={type} value={b[k]} onChange={(e) => update(k, e.target.value)} />
    </Field>
  )
  return (
    <Modal
      open
      width={680}
      title="Planifier une séance"
      onCancel={close}
      okText="Planifier"
      onOk={async () => {
        if (await send('seance', { ...b, starts, ends }, 'Séance publiée')) close()
      }}
    >
      <div className="stack">
        <Field label="Module validé">
          <Select
            value={b.module_id}
            placeholder="Choisir un module"
            onChange={(module_id) => set({ ...b, module_id, topics: [] })}
            options={choices(mine.filter((m) => m.published))}
          />
        </Field>
        {m && (
          <Checkbox.Group value={b.topics} onChange={(v) => update('topics', v)} className="stack">
            {m.chapters.map((c, i) => (
              <div className="chapter" key={i}>
                <b>{c.title}</b>
                {c.items.map((it) => (
                  <Checkbox key={it.id} value={it.id}>
                    {it.title} · {it.minutes} min
                  </Checkbox>
                ))}
              </div>
            ))}
          </Checkbox.Group>
        )}
        <div className="two">
          {input('start', 'Début', 'datetime-local')}
          {input('end', 'Fin', 'datetime-local')}
        </div>
        <div className="between">
          <b>Durée · {ends > starts ? duration((ends - starts) / 60000) : 'Horaires invalides'}</b>
          <Button onClick={() => set({ ...b, start: localDate(now), end: localDate(now + 5400000) })}>
            Commencer maintenant
          </Button>
        </div>
        <div className="two">
          <Field label="Tarif (DH)">
            <InputNumber min={0} value={b.price} onChange={(v) => update('price', v)} />
          </Field>
          <Field label="Places">
            <InputNumber min={1} value={b.capacity} onChange={(v) => update('capacity', v)} />
          </Field>
        </div>
        <Field label="Mode de formation">
          <Select value={b.mode} options={options(modes)} onChange={(v) => update('mode', v)} />
        </Field>
        {b.mode !== 'remote' && input('location', 'Lieu et salle')}
        {b.mode !== 'onsite' && input('link', 'Lien de visioconférence (facultatif)')}
      </div>
    </Modal>
  )
}
const question = () => ({ text: '', options: ['', ''], correct: 0, points: 1 })
export function QuizEditor({ s, close }) {
  const { send } = useAtlas()
  const [quiz, set] = useState(() => (s.quiz.length ? s.quiz : [question()]))
  return (
    <Modal
      open
      width={670}
      title={'QCM · ' + s.title}
      onCancel={close}
      okText="Enregistrer le QCM"
      onOk={async () => {
        if (await send('qcm', { lesson: s.id, quiz }, 'QCM enregistré')) close()
      }}
    >
      <div className="stack">
        <small>
          Sélectionnez la bonne réponse pour chaque question. Le premier rendu verrouille le barème.
        </small>
        {quiz.map((q, i) => {
          const edit = (patch) => set(change(quiz, i, { ...q, ...patch }))
          return (
            <div className="box stack" key={i}>
              <div className="between">
                <b>Question {i + 1}</b>
                <InputNumber
                  min={1}
                  max={100}
                  addonAfter="pts"
                  value={q.points}
                  onChange={(points) => edit({ points })}
                />
                {quiz.length > 1 && <Remove onClick={() => set(quiz.filter((x) => x !== q))} />}
              </div>
              <Input
                value={q.text}
                placeholder="Énoncé"
                onChange={(e) => edit({ text: e.target.value })}
              />
              {q.options.map((v, j) => (
                <div className="row" key={j}>
                  <Radio
                    aria-label={'Bonne réponse ' + (j + 1)}
                    checked={q.correct === j}
                    onChange={() => edit({ correct: j })}
                  />
                  <Input
                    placeholder={'Réponse ' + (j + 1)}
                    value={v}
                    onChange={(e) => edit({ options: change(q.options, j, e.target.value) })}
                  />
                  {q.options.length > 2 && (
                    <Remove
                      onClick={() => edit({ options: q.options.filter((_, k) => k !== j), correct: 0 })}
                    />
                  )}
                </div>
              ))}
              <Button
                disabled={q.options.length >= 8}
                onClick={() => edit({ options: [...q.options, ''] })}
              >
                Ajouter une réponse
              </Button>
            </div>
          )
        })}
        <Button onClick={() => set([...quiz, question()])}>
          <Plus size={16} />
          Ajouter une question
        </Button>
      </div>
    </Modal>
  )
}
