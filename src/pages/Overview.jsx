import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { list, mediaUrl, DEMO } from '../lib/db'
import { Spinner } from '../components/ui'
import Icon from '../components/Icon'

const SITE = (import.meta.env.VITE_SITE_URL || 'http://localhost:5173').replace(/\/$/, '')

export default function Overview() {
  const [d, setD] = useState(null)
  useEffect(() => {
    Promise.all([
      list('projects', { col: 'sort' }),
      list('categories', { col: 'sort' }),
      list('contact_messages', { col: 'created_at', asc: false }).catch(() => []),
      list('education', { col: 'sort' }),
      list('profile'),
    ]).then(([projects, cats, msgs, edu, profile]) => setD({ projects, cats, msgs, edu, profile: profile[0] }))
  }, [])
  if (!d) return <Spinner />

  const unread = d.msgs.filter((m) => !m.is_read).length
  const missing = d.projects.filter((p) => !p.cover_url || !p.summary || !p.challenge)
  const checklist = [
    { ok: !!d.profile?.portrait_url, text: 'Add your portrait photo', to: '/profile' },
    { ok: !!d.profile?.resume_url, text: 'Upload your CV', to: '/profile' },
    { ok: missing.length === 0, text: missing.length ? `Complete ${missing.length} project${missing.length === 1 ? '' : 's'} (cover, summary, challenge)` : 'Every project has a cover, summary and challenge', to: '/t/projects' },
    { ok: d.projects.some((p) => p.featured), text: 'Feature at least one project on the home page', to: '/t/projects' },
    { ok: !!d.profile?.socials?.length, text: 'Add your social links', to: '/profile' },
  ]
  const done = checklist.filter((c) => c.ok).length

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1>Hi {d.profile?.name?.split(' ')[0] || 'there'}.</h1>
          <p className="muted">Everything on your website, in one place. Changes go live on the next page load.</p>
        </div>
        <a className="btn" href={SITE} target="_blank" rel="noreferrer">
          Open website <Icon name="external" size={16} />
        </a>
      </header>

      <div className="stats">
        <Link to="/t/projects" className="stat">
          <strong>{d.projects.length}</strong>
          <span>Projects</span>
        </Link>
        <Link to="/t/categories" className="stat">
          <strong>{d.cats.length}</strong>
          <span>Folders</span>
        </Link>
        <Link to="/t/education" className="stat">
          <strong>{d.edu.filter((e) => e.kind !== 'education').length}</strong>
          <span>Certificates</span>
        </Link>
        <Link to="/messages" className={`stat ${unread ? 'is-hot' : ''}`}>
          <strong>{unread}</strong>
          <span>Unread messages</span>
        </Link>
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-head">
            <h2>Setup checklist</h2>
            <span className="muted small">
              {done}/{checklist.length} done
            </span>
          </div>
          <div className="progress">
            <i style={{ width: `${(done / checklist.length) * 100}%` }} />
          </div>
          <ul className="checklist">
            {checklist.map((c) => (
              <li key={c.text} className={c.ok ? 'ok' : ''}>
                <span className="check">{c.ok && <Icon name="check" size={13} stroke={3} />}</span>
                {c.ok ? <span>{c.text}</span> : <Link to={c.to} className="link-arrow">{c.text} <Icon name="arrow" size={14} /></Link>}
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Latest messages</h2>
            <Link to="/messages" className="small link-arrow">
              Inbox <Icon name="arrow" size={14} />
            </Link>
          </div>
          {d.msgs.length === 0 && <p className="muted">No messages yet.</p>}
          <ul className="mini-msgs">
            {d.msgs.slice(0, 4).map((m) => (
              <li key={m.id} className={m.is_read ? '' : 'is-unread'}>
                <b>{m.name}</b>
                <span className="muted clip">{m.message}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2>Projects by folder</h2>
          <Link to="/t/projects" className="small link-arrow">
            Manage <Icon name="arrow" size={14} />
          </Link>
        </div>
        <div className="folders">
          {d.cats.map((c) => {
            const ps = d.projects.filter((p) => p.category_slug === c.slug)
            return (
              <div key={c.slug} className="folder-col">
                <p className="folder-t">
                  <span className="dot" style={{ background: c.accent }} /> {c.title} <span className="muted">· {ps.length}</span>
                </p>
                <div className="covers">
                  {ps.slice(0, 3).map((p) => (
                    <img key={p.id} src={mediaUrl(p.cover_url)} alt={p.title} title={p.title} loading="lazy" />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>
      {DEMO && (
        <p className="muted small center">
          Demo mode: changes are saved in this browser only. Connect Supabase (see README) to edit the real website.
        </p>
      )}
    </div>
  )
}
