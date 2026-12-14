import { useEffect, useState } from 'react'
import { Field, slugify } from './fields/Field'
import Icon from './Icon'

/**
 * Slide-in form for creating / editing one row.
 * Saves with ⌘/Ctrl + S, closes with Esc (asks first if there are unsaved changes).
 */
export function EditDrawer({ section, row, ctx, onSave, onClose, saving }) {
  const isNew = !row
  const [val, setVal] = useState(() => ({ ...(section.defaults || {}), ...(row || {}) }))
  const [errors, setErrors] = useState({})
  const [dirty, setDirty] = useState(false)
  const [slugTouched, setSlugTouched] = useState(!isNew)

  const set = (k, v) => {
    setDirty(true)
    setVal((cur) => {
      const next = { ...cur, [k]: v }
      // new rows: the slug follows the title until you edit it yourself
      const slugField = section.fields.find((f) => f.type === 'slug')
      if (slugField && k === slugField.from && !slugTouched) next[slugField.key] = slugify(v)
      return next
    })
    if (section.fields.find((f) => f.key === k)?.type === 'slug') setSlugTouched(true)
    if (errors[k]) setErrors((e) => ({ ...e, [k]: null }))
  }

  const validate = () => {
    const e = {}
    for (const f of section.fields) {
      const v = val[f.key]
      if (f.required && (v === undefined || v === null || String(v).trim() === '')) e[f.key] = `${f.label} is required`
      if (f.type === 'slug' && v && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v)) e[f.key] = 'Use lowercase letters, numbers and hyphens only'
    }
    setErrors(e)
    return !Object.keys(e).length
  }

  const submit = (e) => {
    e?.preventDefault()
    if (!validate()) return
    onSave(val)
  }

  const tryClose = () => {
    if (dirty && !window.confirm('Close without saving your changes?')) return
    onClose()
  }

  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') tryClose()
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        submit()
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const title = val[section.titleField]
  return (
    <div className="drawer-bg" onClick={tryClose}>
      <form className="drawer" onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate>
        <header className="drawer-head">
          <div>
            <p className="eyebrow">{isNew ? `New ${section.singular}` : `Edit ${section.singular}`}</p>
            <h2>{title || (isNew ? 'Untitled' : '')}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={tryClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </header>
        <div className="drawer-body">
          <div className="form-grid">
            {section.fields.map((f) => (
              <Field key={f.key} f={f} value={val[f.key]} onChange={(v) => set(f.key, v)} error={errors[f.key]} ctx={ctx} />
            ))}
          </div>
        </div>
        <footer className="drawer-foot">
          <span className="hint">{dirty ? '● Unsaved changes' : 'Ctrl + S to save'}</span>
          <button type="button" className="btn" onClick={tryClose}>
            Cancel
          </button>
          <button className="btn btn-pink" disabled={saving}>
            {saving ? 'Saving…' : isNew ? `Add ${section.singular}` : 'Save changes'}
          </button>
        </footer>
      </form>
    </div>
  )
}
