import React, { useState } from 'react'
import { Modal, Button, Radio, Rate, Input, Tag } from 'antd'
import { useAtlas, SessionRow, Blank, find, modes, Field } from './shared'

export default function Student({ tab, lessons, upcoming, past }) {
  const { now } = useAtlas()
  const [panel, show] = useState()
  const close = () => show(null)
  const active = find(lessons, panel?.id)
  const visible =
    tab === 'home'
      ? upcoming
      : tab === 'history'
        ? past
        : tab === 'reviews'
          ? past.filter((s) => s.records[0].attended)
          : tab === 'results'
            ? lessons.filter((s) => s.hasQuiz)
            : [...upcoming, ...past]
  return (
    <>
      {tab === 'home' && <h3>Séances en cours et à venir</h3>}
      {tab === 'reviews' && <p>Une seule évaluation par séance terminée avec présence confirmée.</p>}
      {!visible.length && <Blank />}
      {visible.map((s) => {
        const b = s.records[0],
          done = s.ends <= now
        return (
          <SessionRow key={s.id} s={s}>
            <div className="row wrap wide">
              <Tag color="blue">{modes[b.mode]}</Tag>
              {b.mode === 'onsite' && s.location}
              <span>
                {b.attended ? 'Présence confirmée' : done ? 'Participation non confirmée' : ''}
              </span>
              {b.mode === 'remote' && s.link && !done && (
                <a href={s.link} target="_blank" rel="noreferrer">
                  Rejoindre la visioconférence
                </a>
              )}
            </div>
            {b.attempt ? (
              <b>
                Résultat du QCM · {b.attempt.score}/{b.attempt.total}
              </b>
            ) : (
              s.hasQuiz && (
                <Button
                  type="primary"
                  disabled={s.starts > now}
                  onClick={() => show({ id: s.id, kind: 'quiz' })}
                >
                  {s.starts > now ? 'QCM à venir' : 'Passer le QCM'}
                </Button>
              )
            )}
            {b.review ? (
              <div className="wide">
                <Rate disabled value={b.review.stars} />
                <p>{b.review.note}</p>
              </div>
            ) : (
              !!b.attended &&
              done && (
                <Button type="primary" onClick={() => show({ id: s.id, kind: 'review' })}>
                  Évaluer la séance
                </Button>
              )
            )}
          </SessionRow>
        )
      })}
      {active && panel.kind === 'quiz' && <Attempt s={active} close={close} />}
      {active && panel.kind === 'review' && <Review s={active} close={close} />}
    </>
  )
}
function Attempt({ s, close }) {
  const { send, toast } = useAtlas(),
    [a, set] = useState([])
  async function submit() {
    const r = await send('repondre', { lesson: s.id, answers: a })
    if (r) {
      toast.success('Votre score · ' + r.score + ' / ' + r.total, 5)
      close()
    }
  }
  return (
    <Modal
      open
      title={'QCM · ' + s.title}
      onCancel={close}
      onOk={submit}
      okText="Valider mes réponses"
      okButtonProps={{ disabled: s.quiz.some((q, i) => a[i] == null) }}
    >
      <div className="stack">
        {s.quiz.map((q, i) => (
          <div key={i} className="chapter stack">
            <b>
              {i + 1}. {q.text} ({q.points} pts)
            </b>
            <Radio.Group
              value={a[i]}
              onChange={(e) => {
                const next = [...a]
                next[i] = e.target.value
                set(next)
              }}
            >
              {q.options.map((v, j) => (
                <div key={j}>
                  <Radio value={j}>{v}</Radio>
                </div>
              ))}
            </Radio.Group>
          </div>
        ))}
      </div>
    </Modal>
  )
}
function Review({ s, close }) {
  const { send } = useAtlas(),
    [stars, rate] = useState(0),
    [note, set] = useState('')
  return (
    <Modal
      open
      title="Comment évaluez-vous cette séance ?"
      okText="Envoyer mon avis"
      okButtonProps={{ disabled: !stars }}
      onCancel={close}
      onOk={async () => {
        if (await send('avis', { lesson: s.id, stars, note }, 'Avis enregistré')) close()
      }}
    >
      <div className="stack">
        <Rate value={stars} onChange={rate} />
        <Field label="Commentaire (facultatif)">
          <Input.TextArea value={note} onChange={(e) => set(e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
