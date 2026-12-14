import { useRef, useState } from 'react'
import { upload, mediaUrl } from '../../lib/db'
import { useToast } from '../ui'
import Icon from '../Icon'

export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/* ── uploads ─────────────────────────────────────────────── */
function useUpload(folder) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = async (files) => {
    setBusy(true)
    try {
      const urls = []
      for (const f of files) urls.push(await upload(f, folder))
      return urls
    } catch (e) {
      toast(`Upload failed: ${e.message}`, 'err')
      return []
    } finally {
      setBusy(false)
    }
  }
  return [busy, run]
}

function Drop({ accept, multiple, onFiles, busy, children }) {
  const input = useRef()
  const [over, setOver] = useState(false)
  return (
    <div
      className={`drop ${over ? 'is-over' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onFiles([...e.dataTransfer.files])
      }}
      onClick={() => input.current.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && input.current.click()}
    >
      <input ref={input} type="file" hidden accept={accept} multiple={multiple} onChange={(e) => onFiles([...e.target.files])} />
      {busy ? <span className="spin-disc" /> : children}
    </div>
  )
}

function SingleUpload({ value, onChange, folder, accept, kind }) {
  const [busy, run] = useUpload(folder)
  const handle = async (files) => {
    const [u] = await run(files.slice(0, 1))
    if (u) onChange(u)
  }
  return (
    <div className="media-one">
      {value && kind === 'image' && (
        <div className="media-prev">
          <img src={mediaUrl(value)} alt="" />
          <button type="button" className="x" onClick={() => onChange(null)} aria-label="Remove"><Icon name="close" size={13} stroke={2.8} /></button>
        </div>
      )}
      {value && kind === 'video' && (
        <div className="media-prev">
          <video src={mediaUrl(value)} muted loop autoPlay playsInline />
          <button type="button" className="x" onClick={() => onChange(null)} aria-label="Remove"><Icon name="close" size={13} stroke={2.8} /></button>
        </div>
      )}
      {value && kind === 'file' && (
        <div className="file-chip">
          <a href={mediaUrl(value)} target="_blank" rel="noreferrer">
            <Icon name="doc" size={17} /> {value.split('/').pop()}
          </a>
          <button type="button" className="x" onClick={() => onChange(null)} aria-label="Remove"><Icon name="close" size={13} stroke={2.8} /></button>
        </div>
      )}
      <Drop accept={accept} busy={busy} onFiles={handle}>
        <span>{value ? `Replace ${kind}` : `Drop a ${kind} or click to upload`}</span>
      </Drop>
      <UrlInput value={value} onChange={onChange} />
    </div>
  )
}

function UrlInput({ value, onChange }) {
  return (
    <input
      className="url-input"
      value={value || ''}
      onChange={(e) => onChange(e.target.value || null)}
      placeholder="…or paste a link"
      aria-label="File link"
    />
  )
}

function ImagesField({ value = [], onChange, folder }) {
  const [busy, run] = useUpload(folder)
  const list = value || []
  const move = (i, d) => {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const next = [...list]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }
  return (
    <div>
      <div className="gal">
        {list.map((u, i) => (
          <div key={u + i} className="gal-item">
            <img src={mediaUrl(u)} alt="" />
            <span className="gal-n">{i + 1}</span>
            <div className="gal-tools">
              <button type="button" onClick={() => move(i, -1)} aria-label="Move left"><Icon name="left" size={14} stroke={2.8} /></button>
              <button type="button" onClick={() => move(i, 1)} aria-label="Move right"><Icon name="right" size={14} stroke={2.8} /></button>
              <button type="button" onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Remove"><Icon name="close" size={13} stroke={2.8} /></button>
            </div>
          </div>
        ))}
        <Drop accept="image/*" multiple busy={busy} onFiles={async (f) => onChange([...list, ...(await run(f))])}>
          <span className="add-lbl"><Icon name="plus" size={16} stroke={2.6} /> Add images</span>
        </Drop>
      </div>
    </div>
  )
}

function TagsField({ value = [], onChange, placeholder }) {
  const [txt, setTxt] = useState('')
  const list = value || []
  const add = () => {
    const t = txt.trim()
    if (t && !list.includes(t)) onChange([...list, t])
    setTxt('')
  }
  return (
    <div className="tags-input">
      {list.map((t) => (
        <span key={t} className="tag">
          {t}
          <button type="button" onClick={() => onChange(list.filter((x) => x !== t))} aria-label={`Remove ${t}`}><Icon name="close" size={13} stroke={2.8} /></button>
        </span>
      ))}
      <input
        value={txt}
        onChange={(e) => setTxt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add()
          }
          if (e.key === 'Backspace' && !txt && list.length) onChange(list.slice(0, -1))
        }}
        onBlur={add}
        placeholder={placeholder || 'Type and press Enter'}
      />
    </div>
  )
}

function LinksField({ value = [], onChange }) {
  const list = value || []
  const set = (i, k, v) => onChange(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)))
  return (
    <div className="links">
      {list.map((l, i) => (
        <div key={i} className="link-row">
          <input value={l.label || ''} onChange={(e) => set(i, 'label', e.target.value)} placeholder="Label (e.g. Behance)" />
          <input value={l.url || ''} onChange={(e) => set(i, 'url', e.target.value)} placeholder="https://…" />
          <button type="button" className="btn btn-ghost" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label="Remove link"><Icon name="close" size={13} stroke={2.8} /></button>
        </div>
      ))}
      <button type="button" className="btn btn-ghost" onClick={() => onChange([...list, { label: '', url: '' }])}>
        <Icon name="plus" size={16} stroke={2.6} /> Add link
      </button>
    </div>
  )
}

/**
 * One form field, picked by f.type
 * ctx: { categories, suggestions } for selects and autocomplete
 */
export function Field({ f, value, onChange, error, ctx = {} }) {
  const id = `f-${f.key}`
  let input
  switch (f.type) {
    case 'textarea':
      input = <textarea id={id} rows={f.rows || 3} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} />
      break
    case 'number':
      input = <input id={id} type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
      break
    case 'bool':
      input = (
        <label className="switch">
          <input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span className="switch-ui" />
          <span>{value ? 'Yes' : 'No'}</span>
        </label>
      )
      break
    case 'color':
      input = (
        <div className="color-row">
          <input id={id} type="color" value={value || '#FF98A2'} onChange={(e) => onChange(e.target.value)} />
          <input value={value || ''} onChange={(e) => onChange(e.target.value)} />
          {['#FF98A2', '#EFEFEF', '#C8C8C8'].map((c) => (
            <button key={c} type="button" className="swatch" style={{ background: c }} onClick={() => onChange(c)} aria-label={`Use ${c}`} />
          ))}
        </div>
      )
      break
    case 'select': {
      const opts = f.options || (f.source === 'categories' ? (ctx.categories || []).map((c) => ({ value: c.slug, label: c.title })) : [])
      input = (
        <select id={id} value={value || ''} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">Choose…</option>
          {opts.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )
      break
    }
    case 'tags':
      input = <TagsField value={value} onChange={onChange} placeholder={f.placeholder} />
      break
    case 'image':
      input = <SingleUpload value={value} onChange={onChange} folder={f.folder} accept="image/*" kind="image" />
      break
    case 'images':
      input = <ImagesField value={value} onChange={onChange} folder={f.folder} />
      break
    case 'video':
      input = <SingleUpload value={value} onChange={onChange} folder={f.folder} accept="video/mp4,video/webm" kind="video" />
      break
    case 'file':
      input = <SingleUpload value={value} onChange={onChange} folder={f.folder} accept={f.accept} kind="file" />
      break
    case 'links':
      input = <LinksField value={value} onChange={onChange} />
      break
    case 'readonly':
      input = <div className="readonly">{String(value ?? '')}</div>
      break
    case 'slug':
      input = (
        <div className="slug-row">
          <span>/</span>
          <input id={id} value={value || ''} onChange={(e) => onChange(slugify(e.target.value))} />
        </div>
      )
      break
    default: {
      const list = f.suggest ? ctx.suggestions?.[f.suggest] : null
      input = (
        <>
          <input id={id} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} list={list ? `${id}-list` : undefined} />
          {list && (
            <datalist id={`${id}-list`}>
              {list.map((x) => (
                <option key={x} value={x} />
              ))}
            </datalist>
          )}
        </>
      )
    }
  }
  return (
    <div className={`field ${f.col === 2 ? 'span-2' : ''} ${error ? 'has-err' : ''}`}>
      <label htmlFor={id}>
        {f.label}
        {f.required && <b className="req">*</b>}
      </label>
      {input}
      {error ? <p className="err">{error}</p> : f.help ? <p className="help">{f.help}</p> : null}
    </div>
  )
}
