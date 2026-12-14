import { useEffect, useMemo, useState } from 'react'
import { list, update, remove } from '../lib/db'
import { Spinner, Empty, useToast, useConfirm } from '../components/ui'

const when = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const mins = (Date.now() - d) / 60000
  if (mins < 60) return `${Math.max(1, Math.round(mins))} min ago`
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Inbox for the contact form */
export default function Messages({ onCount }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [rows, setRows] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [tab, setTab] = useState('all')

  const load = async () => {
    try {
      const r = await list('contact_messages', { col: 'created_at', asc: false })
      setRows(r)
      onCount?.(r.filter((m) => !m.is_read).length)
    } catch (e) {
      toast(e.message, 'err')
      setRows([])
    }
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = useMemo(() => (rows || []).filter((m) => (tab === 'unread' ? !m.is_read : true)), [rows, tab])
  const open = rows?.find((m) => m.id === openId)

  const select = async (m) => {
    setOpenId(m.id)
    if (!m.is_read) {
      await update('contact_messages', m.id, { is_read: true }).catch(() => {})
      load()
    }
  }
  const toggleRead = async (m) => {
    await update('contact_messages', m.id, { is_read: !m.is_read })
    load()
  }
  const del = async (m) => {
    if (!(await confirm({ title: 'Delete this message?', text: `From ${m.name}. This can’t be undone.`, ok: 'Delete', danger: true }))) return
    await remove('contact_messages', m.id)
    setOpenId(null)
    toast('Message deleted')
    load()
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Inbox</p>
          <h1>Messages</h1>
          <p className="muted">Everything people send through your Contact page.</p>
        </div>
        <div className="seg">
          <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>All</button>
          <button className={tab === 'unread' ? 'on' : ''} onClick={() => setTab('unread')}>
            Unread {rows ? `(${rows.filter((m) => !m.is_read).length})` : ''}
          </button>
        </div>
      </header>
      {!rows && <Spinner />}
      {rows && shown.length === 0 && <Empty>{tab === 'unread' ? 'All caught up. No unread messages.' : 'No messages yet.'}</Empty>}
      {rows && shown.length > 0 && (
        <div className="inbox">
          <ul className="inbox-list">
            {shown.map((m) => (
              <li key={m.id}>
                <button className={`msg ${m.id === openId ? 'is-open' : ''} ${m.is_read ? '' : 'is-unread'}`} onClick={() => select(m)}>
                  <span className="msg-top">
                    <b>{m.name}</b>
                    <span className="muted small">{when(m.created_at)}</span>
                  </span>
                  <span className="msg-sub">{m.subject || 'No subject'}</span>
                  <span className="msg-prev muted">{m.message}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="inbox-view">
            {!open && <Empty>Pick a message to read it.</Empty>}
            {open && (
              <article className="card msg-full">
                <header>
                  <div>
                    <h2>{open.subject || 'No subject'}</h2>
                    <p className="muted">
                      {open.name} · <a href={`mailto:${open.email}`}>{open.email}</a> · {new Date(open.created_at).toLocaleString()}
                    </p>
                  </div>
                </header>
                <p className="msg-body">{open.message}</p>
                <footer className="row-actions">
                  <a className="btn btn-pink" href={`mailto:${open.email}?subject=${encodeURIComponent('Re: ' + (open.subject || 'Your message'))}`}>
                    Reply by email
                  </a>
                  <button className="btn" onClick={() => toggleRead(open)}>
                    Mark as {open.is_read ? 'unread' : 'read'}
                  </button>
                  <button className="btn btn-ghost danger" onClick={() => del(open)}>
                    Delete
                  </button>
                </footer>
              </article>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
