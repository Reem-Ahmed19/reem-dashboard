import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { SECTIONS } from '../config/tables'
import { list, insert, update, remove, mediaUrl, DEMO, PK } from '../lib/db'
import { EditDrawer } from '../components/EditDrawer'
import { Spinner, Empty, useToast, useConfirm } from '../components/ui'
import Icon from '../components/Icon'

const SITE = (import.meta.env.VITE_SITE_URL || 'http://localhost:5173').replace(/\/$/, '')

// the first text column (usually the title) gets the most room; other text columns stay narrower
function colClass(col, i, cols) {
  if (col.type) return `col-${col.type}`
  const main = cols.findIndex((c) => !c.type)
  return i === main ? 'col-text col-main' : 'col-text col-side'
}

function Cell({ col, row, cats }) {
  const v = row[col.key]
  switch (col.type) {
    case 'thumb':
      return v ? <img className="thumb" src={mediaUrl(v)} alt="" loading="lazy" /> : <span className="thumb ph" />
    case 'swatch':
      return <span className="swatch big" style={{ background: v || '#333' }} />
    case 'bool':
      return v ? <span className="pill on">Yes</span> : <span className="muted">No</span>
    case 'badge':
      return <span className="pill">{v}</span>
    case 'tags':
      return <span className="muted small">{(v || []).join(', ')}</span>
    case 'category':
      return <span className="pill">{cats.find((c) => c.slug === v)?.title || v || 'None'}</span>
    default:
      return <span className="clip">{v ?? ''}</span>
  }
}

export default function TablePage() {
  const { section: key } = useParams()
  const section = SECTIONS.find((s) => s.key === key)
  const toast = useToast()
  const confirm = useConfirm()
  const [rows, setRows] = useState(null)
  const [cats, setCats] = useState([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState({})
  const [editing, setEditing] = useState(null) // null | 'new' | row
  const [saving, setSaving] = useState(false)
  const idKey = PK[section?.table] || 'id'
  const sortKey = section?.sortable === true ? 'sort' : section?.sortable || null

  const load = async () => {
    try {
      setRows(await list(section.table, section.order))
      setCats(await list('categories', { col: 'sort' }))
    } catch (e) {
      toast(e.message, 'err')
      setRows([])
    }
  }
  useEffect(() => {
    setRows(null)
    setQ('')
    setFilter({})
    setEditing(null)
    if (section) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const suggestions = useMemo(() => {
    const out = {}
    for (const f of section?.fields || []) if (f.suggest) out[f.suggest] = [...new Set((rows || []).map((r) => r[f.suggest]).filter(Boolean))]
    return out
  }, [rows, section])

  const shown = useMemo(() => {
    let r = rows || []
    for (const [k, v] of Object.entries(filter)) if (v) r = r.filter((x) => x[k] === v)
    if (q.trim()) {
      const t = q.toLowerCase()
      r = r.filter((x) => section.columns.some((c) => String(x[c.key] ?? '').toLowerCase().includes(t)) || String(x[section.titleField] ?? '').toLowerCase().includes(t))
    }
    return r
  }, [rows, q, filter, section])

  if (!section) return <Empty>That section doesn’t exist.</Empty>

  const save = async (val) => {
    setSaving(true)
    try {
      const clean = { ...val }
      if (editing === 'new') {
        if (sortKey && clean[sortKey] == null) clean[sortKey] = Math.max(0, ...(rows || []).map((r) => r[sortKey] || 0)) + 1
        delete clean[idKey]
        await insert(section.table, clean)
        toast(`${cap(section.singular)} added`)
      } else {
        const id = editing[idKey]
        const { [idKey]: _drop, ...patch } = clean
        await update(section.table, id, patch)
        // demo mode: keep projects linked when a folder's slug changes (the database does this itself)
        if (DEMO && section.table === 'categories' && editing.slug !== clean.slug) {
          const ps = await list('projects')
          for (const p of ps.filter((p) => p.category_slug === editing.slug)) await update('projects', p.id, { category_slug: clean.slug })
        }
        toast('Saved. The website updates on the next page load.')
      }
      setEditing(null)
      load()
    } catch (e) {
      toast(e.message, 'err')
    } finally {
      setSaving(false)
    }
  }

  const del = async (row) => {
    const ok = await confirm({
      title: `Delete “${row[section.titleField]}”?`,
      text: 'It will disappear from the website. This can’t be undone.',
      ok: 'Delete',
      danger: true,
    })
    if (!ok) return
    try {
      await remove(section.table, row[idKey])
      toast('Deleted')
      load()
    } catch (e) {
      toast(e.message, 'err')
    }
  }

  const duplicate = async (row) => {
    const { [idKey]: _id, ...copy } = row
    copy[section.titleField] = `${row[section.titleField]} (copy)`
    if ('slug' in copy) copy.slug = `${row.slug}-copy`
    if (sortKey) copy[sortKey] = Math.max(0, ...(rows || []).map((r) => r[sortKey] || 0)) + 1
    try {
      await insert(section.table, copy)
      toast('Duplicated')
      load()
    } catch (e) {
      toast(e.message, 'err')
    }
  }

  // swap order with the neighbour (works on the full list, not the filtered one)
  const move = async (row, dir) => {
    const all = rows
    const i = all.indexOf(row)
    const j = i + dir
    if (j < 0 || j >= all.length) return
    const a = all[i]
    const b = all[j]
    const av = a[sortKey] ?? i + 1
    const bv = b[sortKey] ?? j + 1
    try {
      await update(section.table, a[idKey], { [sortKey]: bv === av ? av + dir : bv })
      await update(section.table, b[idKey], { [sortKey]: av })
      load()
    } catch (e) {
      toast(e.message, 'err')
    }
  }

  const siteLink = (row) => {
    if (section.table === 'projects') return `${SITE}/work/${row.slug}`
    if (section.table === 'categories') return `${SITE}/folders/${row.slug}`
    return null
  }

  const filtersActive = q || Object.values(filter).some(Boolean)

  // fixed width for the buttons column so the table never needs to scroll sideways
  const actionCount = 1 + (section && (section.table === 'projects' || section.table === 'categories') ? 1 : 0) + (section?.noCreate ? 0 : 1) + (section?.noDelete ? 0 : 1)
  const actionsWidth = 28 + 58 + (actionCount - 1) * 42

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{section.group}</p>
          <h1>{section.label}</h1>
          <p className="muted">{rows ? `${rows.length} ${rows.length === 1 ? section.singular : section.plural || section.singular + 's'}` : ' '}</p>
        </div>
        {!section.noCreate && (
          <button className="btn btn-pink" onClick={() => setEditing('new')}>
            <Icon name="plus" size={17} stroke={2.6} /> New {section.singular}
          </button>
        )}
      </header>

      <div className="toolbar">
        <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${section.label.toLowerCase()}…`} />
        {(section.filters || []).map((fl) => {
          const opts = fl.options
            ? fl.options.map((o) => ({ value: o, label: o }))
            : fl.source === 'categories'
              ? cats.map((c) => ({ value: c.slug, label: c.title }))
              : [...new Set((rows || []).map((r) => r[fl.key]).filter(Boolean))].map((o) => ({ value: o, label: o }))
          return (
            <select key={fl.key} value={filter[fl.key] || ''} onChange={(e) => setFilter((f) => ({ ...f, [fl.key]: e.target.value }))}>
              <option value="">All {fl.label.toLowerCase()}s</option>
              {opts.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )
        })}
        {filtersActive && (
          <button className="btn btn-ghost" onClick={() => (setQ(''), setFilter({}))}>
            Clear
          </button>
        )}
      </div>

      {!rows && <Spinner />}
      {rows && shown.length === 0 && (
        <Empty
          action={
            !filtersActive && !section.noCreate ? (
              <button className="btn btn-pink" onClick={() => setEditing('new')}>
                <Icon name="plus" size={17} stroke={2.6} /> Add the first {section.singular}
              </button>
            ) : null
          }
        >
          {filtersActive ? 'Nothing matches that search.' : `No ${section.plural || section.singular + 's'} yet.`}
        </Empty>
      )}
      {rows && shown.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {sortKey && !filtersActive && <th className="w-order">Order</th>}
                {section.columns.map((c, ci) => (
                  <th key={c.key} className={colClass(c, ci, section.columns)}>{c.label || ''}</th>
                ))}
                <th className="w-actions" style={{ width: actionsWidth }} />
              </tr>
            </thead>
            <tbody>
              {shown.map((row, i) => (
                <tr key={row[idKey]} onDoubleClick={() => setEditing(row)}>
                  {sortKey && !filtersActive && (
                    <td className="w-order">
                      <div className="order">
                        <button onClick={() => move(row, -1)} disabled={i === 0} aria-label="Move up"><Icon name="up" size={15} stroke={2.8} /></button>
                        <button onClick={() => move(row, 1)} disabled={i === shown.length - 1} aria-label="Move down"><Icon name="down" size={15} stroke={2.8} /></button>
                      </div>
                    </td>
                  )}
                  {section.columns.map((c, ci) => (
                    <td key={c.key} onClick={() => setEditing(row)} className={`clickable ${colClass(c, ci, section.columns)}`} data-label={c.label || undefined}>
                      <Cell col={c} row={row} cats={cats} />
                    </td>
                  ))}
                  <td className="w-actions" style={{ width: actionsWidth }}>
                    <div className="row-actions">
                      <button className="btn btn-sm" onClick={() => setEditing(row)}>Edit</button>
                      {siteLink(row) && (
                        <a className="btn btn-sm btn-ghost btn-ico" href={siteLink(row)} target="_blank" rel="noreferrer" title="Open on the website">
                          <Icon name="external" size={17} />
                        </a>
                      )}
                      {!section.noCreate && (
                        <button className="btn btn-sm btn-ghost btn-ico" onClick={() => duplicate(row)} title="Duplicate"><Icon name="copy" size={17} /></button>
                      )}
                      {!section.noDelete && (
                        <button className="btn btn-sm btn-ghost btn-ico danger" onClick={() => del(row)} title="Delete"><Icon name="trash" size={17} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EditDrawer
          key={editing === 'new' ? 'new' : editing[idKey]}
          section={section}
          row={editing === 'new' ? null : editing}
          ctx={{ categories: cats, suggestions }}
          saving={saving}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
