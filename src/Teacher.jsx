import React, { useState } from 'react'
import { Alert, Button, Modal, Select, Tag, Progress, Rate } from 'antd'
import { Plus, Radio, CalendarDays } from 'lucide-react'
import {
  useAtlas,
  Person,
  Field,
  find,
  Blank,
  SessionRow,
  Program,
  Status,
  phase,
  modes,
  options,
  date,
  time,
} from './shared'
import { Specialties } from './public'
import { ModuleEditor, Schedule, QuizEditor } from './Editors'

export default function Teacher({ tab, mine, upcoming, past }) {
  const { me, send, now } = useAtlas()
  const [panel, show] = useState(null),
    [special, set] = useState(me.specialties)
  const close = () => show(null),
    lessons = [...upcoming, ...past]
  const s = find(lessons, panel?.id)
  const courses = mine.filter((m) => m.published)
  const visible =
    tab === 'home'
      ? upcoming
      : lessons.filter((s) =>
          tab === 'presence' ? s.mode !== 'onsite' : tab === 'results' ? s.hasQuiz : true,
        )
  return (
    <>
      {me.status !== 'approved' && (
        <Alert
          type="warning"
          showIcon
          message={me.status === 'pending' ? 'Profil en attente de validation' : 'Profil refusé'}
          description={
            me.reason || 'Vous pourrez proposer des formations après validation par un administrateur.'
          }
        />
      )}
      {(tab === 'profile' || me.status !== 'approved') && (
        <div className="box stack">
          <Person user={me} detail={me.email} />
          <Specialties value={special} onChange={set} />
          <Button
            onClick={() => send('specialites', { specialties: special }, 'Spécialités enregistrées')}
          >
            {me.status === 'refused' ? 'Soumettre de nouveau' : 'Enregistrer mes spécialités'}
          </Button>
        </div>
      )}
      {me.status === 'approved' && (
        <>
          {['home', 'modules', 'sessions'].includes(tab) && (
            <div className="row wrap">
              <Button type="primary" onClick={() => show({ type: 'edit' })}>
                <Plus size={16} />
                Nouveau module
              </Button>
              <Button disabled={!courses.length} onClick={() => show({ type: 'plan' })}>
                <CalendarDays size={16} />
                Planifier une séance
              </Button>
            </div>
          )}
          {tab === 'modules' && (
            <>
              {!mine.length && <Blank />}
              {mine.map((m) => (
                <div className="box stack" key={m.id}>
                  <div className="between">
                    <h3>{m.title}</h3>
                    <Status value={m.status} />
                  </div>
                  <p>{m.description}</p>
                  {m.reason && <Alert type="warning" message={'Motif du refus · ' + m.reason} />}
                  <details>
                    <summary>Voir le programme</summary>
                    <Program module={m} />
                  </details>
                  <div className="row wrap">
                    <Button onClick={() => show({ type: 'edit', m })}>Modifier</Button>
                    {m.published && (
                      <Button type="primary" onClick={() => show({ type: 'plan', m })}>
                        Planifier
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}
          {['home', 'sessions', 'results', 'presence'].includes(tab) && (
            <>
              {tab === 'home' && <h3>Séances en cours et à venir</h3>}
              {!visible.length && <Blank />}
              {visible.map((s) => (
                <SessionRow key={s.id} s={s}>
                  {s.mode !== 'onsite' && (
                    <Button
                      type={phase(s, now) === 'live' ? 'primary' : 'default'}
                      onClick={() => show({ type: 'live', id: s.id })}
                    >
                      <Radio size={16} />
                      Présences
                    </Button>
                  )}
                  <Button onClick={() => show({ type: 'list', id: s.id })}>
                    Inscrits et résultats ({s.count})
                  </Button>
                  {!s.records.some((r) => r.attempt) && (
                    <Button onClick={() => show({ type: 'quiz', id: s.id })}>
                      {s.hasQuiz ? 'Modifier le QCM' : 'Créer un QCM'}
                    </Button>
                  )}
                </SessionRow>
              ))}
            </>
          )}
        </>
      )}
      {panel?.type === 'edit' && <ModuleEditor initial={panel.m} close={close} />}
      {panel?.type === 'plan' && <Schedule initial={panel.m} mine={mine} close={close} />}
      {s && panel.type === 'quiz' && <QuizEditor s={s} close={close} />}
      {s && panel.type === 'live' && <Attendance s={s} close={close} />}
      {s && panel.type === 'list' && (
        <Modal
          open
          width={680}
          footer={null}
          title={'Inscrits et résultats · ' + s.title}
          onCancel={close}
        >
          <div className="stack">
            {!s.count && <Blank>Aucun inscrit</Blank>}
            {s.records.map((b) => (
              <div key={b.id} className="box stack">
                <Person user={b} detail={b.email + ' · ' + b.phone} />
                <div className="between">
                  <span>{modes[b.mode]}</span>
                  <b>
                    {b.attempt ? 'QCM · ' + b.attempt.score + '/' + b.attempt.total : 'Aucun résultat'}
                  </b>
                  {b.attended ? (
                    <Tag color="green">Présence confirmée</Tag>
                  ) : b.mode === 'onsite' && s.starts <= now ? (
                    <Button
                      onClick={() => send('emarger', { id: b.id, lesson: s.id }, 'Présence enregistrée')}
                    >
                      Marquer présent
                    </Button>
                  ) : (
                    <Tag>Non confirmé</Tag>
                  )}
                </div>
                {b.review && (
                  <div>
                    <Rate disabled value={b.review.stars} />
                    <p>{b.review.note}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
function Attendance({ s, close }) {
  const { send, now } = useAtlas(),
    [seconds, set] = useState(30)
  const current = s.history.find((c) => c.deadline > now)
  const remote = s.records.filter((r) => r.mode === 'remote')
  return (
    <Modal open width={680} footer={null} title={'Présences · ' + s.title} onCancel={close}>
      <div className="stack">
        {phase(s, now) === 'live' ? (
          <div className="row wrap">
            <Select
              value={seconds}
              onChange={set}
              options={[15, 30, 60, 120].map((value) => ({ value, label: value + ' s' }))}
            />
            <Button
              type="primary"
              disabled={!!current || !remote.length}
              onClick={() =>
                send('appel', { lesson: s.id, seconds }, 'Appel envoyé aux apprenants à distance')
              }
            >
              <Radio size={16} />
              {current
                ? 'Appel en cours · ' + Math.ceil((current.deadline - now) / 1000) + ' s'
                : 'Lancer la vérification'}
            </Button>
          </div>
        ) : (
          <small>Les appels s’effectuent pendant la séance.</small>
        )}
        {!remote.length ? (
          <Blank>Aucun inscrit à distance</Blank>
        ) : (
          <>
            <h3>Taux de réponse</h3>
            {remote.map((b) => {
              const replies = s.history.flatMap((c) => c.replies.filter((r) => r.booking === b.id)),
                n = replies.filter((r) => r.confirmed).length
              return (
                <div key={b.id}>
                  <div className="between">
                    <b>{b.name}</b>
                    <span>
                      {n} / {replies.length}
                    </span>
                  </div>
                  {replies.length > 0 && <Progress percent={Math.round((100 * n) / replies.length)} />}
                </div>
              )
            })}
          </>
        )}
        <h3>Historique des appels</h3>
        {!s.history.length && <small>Aucune vérification pour le moment.</small>}
        {s.history.map((c) => (
          <div className="chapter stack" key={c.id}>
            <b>
              {date(c.launched)} · {date(c.launched, { timeStyle: 'medium' })} →{' '}
              {date(c.deadline, { timeStyle: 'medium' })}
            </b>
            {[true, false].map((ok) => {
              const rows = c.replies.filter((r) => Boolean(r.confirmed) === ok)
              return (
                <div key={String(ok)}>
                  <Tag color={ok ? 'green' : 'orange'}>
                    {ok ? 'Présents' : c.deadline > now ? 'En attente' : 'Sans réponse'} · {rows.length}
                  </Tag>
                  {rows.map((r) => find(remote, r.booking)?.name).join(', ')}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </Modal>
  )
}
