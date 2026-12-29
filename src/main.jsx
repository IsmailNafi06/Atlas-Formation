import React, { useEffect, useState, useRef, useCallback } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation, Navigate } from 'react-router-dom'
import { ConfigProvider, Button, Spin, Alert, message, Modal, Progress } from 'antd'
import frFR from 'antd/locale/fr_FR'
import { ArrowUpRight, LogOut, Radio } from 'lucide-react'
import { agir, lireBase } from './api'
import { vue } from './vue'
import { Context, roles, Person } from './shared'
import { Catalog, Detail, Auth } from './public'
import Dashboard from './Dashboard'
import '@fontsource-variable/manrope'
import './style.css'

function App() {
  const [data, set] = useState()
  const [clock, tick] = useState(Date.now())
  const [offline, setOffline] = useState(false)
  const [toast, holder] = message.useMessage()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const seq = useRef(0)
  const channel = useRef(null)

  const refresh = useCallback(async () => {
    const numero = ++seq.current
    try {
      const db = await lireBase()
      if (numero !== seq.current) return
      const page = vue(db, sessionStorage.getItem('atlas-utilisateur'))
      if (!page.me) sessionStorage.removeItem('atlas-utilisateur')
      set(page)
      tick(Date.now())
      setOffline(false)
    } catch {
      setOffline(true)
    }
  }, [])

  useEffect(() => {
    refresh()
    // Les onglets ouverts sur la même adresse sont prévenus immédiatement.
    // Le polling conserve la synchronisation si le compte est ouvert ailleurs.
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('atlas-modification')
      channel.current.onmessage = refresh
    }
    const sync = setInterval(refresh, 1000)
    window.addEventListener('focus', refresh)
    return () => {
      channel.current?.close()
      clearInterval(sync)
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  async function send(action, values = {}, msg) {
    try {
      const result = await agir(action, values, sessionStorage.getItem('atlas-utilisateur'))
      if (action === 'connexion' || action === 'inscription')
        sessionStorage.setItem('atlas-utilisateur', result.userId)
      if (action === 'deconnexion') sessionStorage.removeItem('atlas-utilisateur')
      await refresh()
      channel.current?.postMessage('actualiser')
      if (msg) toast.success(msg)
      return result
    } catch (e) {
      toast.error(e.isAxiosError ? 'JSON Server est indisponible. Vérifiez le terminal.' : e.message)
      return false
    }
  }
  if (!data)
    return (
      <div className="loading">
        {offline ? (
          <Button onClick={refresh}>Serveur indisponible · Réessayer</Button>
        ) : (
          <Spin size="large" />
        )}
      </div>
    )
  const { me } = data,
    now = clock
  const calls =
    me?.role === 'student'
      ? data.sessions.flatMap((s) =>
          s.history
            .filter((c) => c.deadline > now && c.replies.some((r) => !r.confirmed))
            .map((c) => ({ ...c, title: s.title })),
        )
      : []
  const call = calls[0]
  const home = pathname === '/'
  return (
    <Context.Provider value={{ ...data, now, send, toast }}>
      {holder}
      <header>
        <div className="container between">
          <Link to="/" className="logo">
            <img src="/atlas.svg" />
            Atlas<span>Formation</span>
          </Link>
          <nav>
            {!home && <Link to="/">Catalogue</Link>}
            {!me && (
              <Link className="teach" to="/inscription/formateur">
                Devenir formateur
              </Link>
            )}
            {me ? (
              <>
                <Link className="account" to="/espace">
                  <Person user={me} detail={roles[me.role]} />
                </Link>
                <Link to="/espace">
                  <Button type="primary">Mon espace</Button>
                </Link>
                <Button
                  aria-label="Déconnexion"
                  title="Déconnexion"
                  onClick={async () => {
                    if (await send('deconnexion')) nav('/')
                  }}
                >
                  <LogOut size={16} />
                </Button>
              </>
            ) : (
              <>
                <Link to="/connexion">
                  <Button>Connexion</Button>
                </Link>
                <Link to="/inscription">
                  <Button type="primary">
                    S’inscrire <ArrowUpRight size={16} />
                  </Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      {offline && (
        <Alert type="warning" message="Serveur indisponible. Nouvelle tentative automatique…" />
      )}
      <main className="container">
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/seance/:id" element={<Detail />} />
          {['connexion', 'inscription', 'inscription/formateur'].map((p) => (
            <Route
              key={p}
              path={'/' + p}
              element={me ? <Navigate to="/espace" /> : <Auth key={p} page={p} />}
            />
          ))}
          <Route path="/espace/*" element={me ? <Dashboard /> : <Navigate to="/connexion" />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
      <footer className="container between">
        <span>Atlas Formation · Ismail Nafi &amp; Ayman Allalou</span>
        <Link to="/">Catalogue des formations</Link>
      </footer>
      {call && (
        <Modal open centered closable={false} footer={null} width={415}>
          <div className="stack center">
            <Radio color="#324af5" size={36} />
            <h2>Confirmez votre présence</h2>
            <p>{call.title} · Appel en direct</p>
            <Progress
              type="circle"
              percent={(100 * (call.deadline - now)) / (call.deadline - call.launched)}
              format={() => Math.ceil((call.deadline - now) / 1000) + ' s'}
            />
            <Button
              size="large"
              type="primary"
              onClick={() => send('confirmer', { id: call.id }, 'Présence confirmée')}
            >
              Je suis présent
            </Button>
          </div>
        </Modal>
      )}
    </Context.Provider>
  )
}
createRoot(document.getElementById('root')).render(
  <ConfigProvider
    locale={frFR}
    theme={{
      token: {
        colorPrimary: '#304cf5',
        fontFamily: 'Manrope Variable, sans-serif',
        borderRadius: 10,
        controlHeight: 40,
        colorText: '#122041',
        fontWeightStrong: 800,
      },
    }}
  >
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </ConfigProvider>,
)
