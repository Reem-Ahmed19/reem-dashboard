import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { SECTIONS } from './config/tables'
import { DEMO, getSession, onAuth, signIn, signOut, checkAdmin, resetDemo, list } from './lib/db'
import { Logo, Spinner, useConfirm } from './components/ui'
import Icon from './components/Icon'
import Overview from './pages/Overview'
import Profile from './pages/Profile'
import Messages from './pages/Messages'
import TablePage from './pages/TablePage'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await signIn(email.trim(), password)
    } catch (e2) {
      setErr(e2.message === 'Invalid login credentials' ? 'Wrong email or password.' : e2.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <Logo size={56} />
        <h1>Dashboard</h1>
        <p className="muted">Sign in to edit your website.</p>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn btn-pink" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}

function NotAdmin({ email }) {
  return (
    <div className="login">
      <div className="login-card">
        <Logo size={56} />
        <h1>Almost there</h1>
        <p className="muted">
          You’re signed in as <b>{email}</b>, but this account isn’t an admin yet. Run the last line of
          <code> supabase/admin.sql</code> with this email, then refresh.
        </p>
        <button className="btn" onClick={signOut}>
          Sign out
        </button>
      </div>
    </div>
  )
}

const GROUPS = ['Work', 'About me', 'Website']

function Sidebar({ unread, email, open, onClose }) {
  const confirm = useConfirm()
  return (
    <aside className={`side ${open ? 'is-open' : ''}`}>
      <div className="side-brand">
        <Logo size={30} />
        <div>
          <b>Reem Ahmed</b>
          <span>Dashboard</span>
        </div>
      </div>
      <nav onClick={onClose}>
        <NavLink to="/" end className="nav">
          <Icon name="home" /> Overview
        </NavLink>
        <NavLink to="/messages" className="nav">
          <Icon name="mail" /> Messages {unread > 0 && <span className="badge">{unread}</span>}
        </NavLink>
        {GROUPS.map((g) => (
          <div key={g} className="nav-group">
            <p>{g}</p>
            {g === 'Website' && (
              <NavLink to="/profile" className="nav">
                <Icon name="user" /> Profile
              </NavLink>
            )}
            {SECTIONS.filter((s) => s.group === g).map((s) => (
              <NavLink key={s.key} to={`/t/${s.key}`} className="nav">
                <Icon name={s.icon} /> {s.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="side-foot">
        {DEMO ? (
          <>
            <span className="pill demo">Demo mode</span>
            <button
              className="btn btn-ghost btn-sm"
              onClick={async () => {
                if (await confirm({ title: 'Reset demo data?', text: 'Puts back the original content.', ok: 'Reset' })) {
                  resetDemo()
                  location.reload()
                }
              }}
            >
              Reset demo
            </button>
          </>
        ) : (
          <>
            <span className="muted small clip">{email}</span>
            <button className="btn btn-ghost btn-sm" onClick={signOut}>
              Sign out
            </button>
          </>
        )}
      </div>
    </aside>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [admin, setAdmin] = useState(null)
  const [unread, setUnread] = useState(0)
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    getSession().then(setSession)
    return onAuth(setSession)
  }, [])
  useEffect(() => {
    if (!session) return
    checkAdmin().then(setAdmin)
  }, [session])
  useEffect(() => {
    if (!admin) return
    list('contact_messages')
      .then((m) => setUnread(m.filter((x) => !x.is_read).length))
      .catch(() => {})
  }, [admin, pathname])
  useEffect(() => setMenu(false), [pathname])
  // browser-tab title for each page
  useEffect(() => {
    const sec = SECTIONS.find((s) => pathname === `/t/${s.key}`)
    const name = pathname === '/' ? 'Overview' : pathname === '/messages' ? 'Messages' : pathname === '/profile' ? 'Profile' : sec ? sec.label : 'Not found'
    document.title = `${name} · Dashboard · Reem Ahmed`
  }, [pathname])

  if (session === undefined) return <Spinner label="Starting" />
  if (!session) return <Login />
  if (admin === null) return <Spinner label="Checking access" />
  if (!admin) return <NotAdmin email={session.user.email} />

  return (
    <div className="app">
      <Sidebar unread={unread} email={session.user.email} open={menu} onClose={() => setMenu(false)} />
      <button className="menu-toggle" onClick={() => setMenu((m) => !m)} aria-label="Menu">
        <Icon name="menu" size={20} />
      </button>
      <main className="main">
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/messages" element={<Messages onCount={setUnread} />} />
          <Route path="/t/:section" element={<TablePage />} />
          <Route
            path="*"
            element={
              <div className="empty-page">
                <h1>Page not found</h1>
                <p className="muted">This dashboard page doesn’t exist.</p>
                <Link to="/" className="btn">
                  <Icon name="home" size={17} /> Back to overview
                </Link>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  )
}
