import { useEffect, useState } from 'react'
import { PROFILE_FIELDS } from '../config/tables'
import { getOne, update, insert } from '../lib/db'
import { Field } from '../components/fields/Field'
import { Spinner, useToast } from '../components/ui'

export default function Profile() {
  const toast = useToast()
  const [val, setVal] = useState(null)
  const [exists, setExists] = useState(true)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getOne('profile', 1)
      .then((p) => {
        setExists(!!p)
        setVal(p || { id: 1, name: '', socials: [] })
      })
      .catch((e) => toast(e.message, 'err'))
  }, [toast])

  const save = async (e) => {
    e?.preventDefault()
    setSaving(true)
    try {
      const { id: _id, ...patch } = val
      if (exists) await update('profile', 1, patch)
      else await insert('profile', { id: 1, ...patch })
      setExists(true)
      setDirty(false)
      toast('Profile saved')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    const k = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        save()
      }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  if (!val) return <Spinner />
  return (
    <form className="page" onSubmit={save}>
      <header className="page-head">
        <div>
          <p className="eyebrow">Website</p>
          <h1>Profile</h1>
          <p className="muted">Your name, bio, photo, CV and links. They appear on About, Resume, Contact and the footer.</p>
        </div>
        <button className="btn btn-pink" disabled={saving || !dirty}>
          {saving ? 'Saving…' : dirty ? 'Save profile' : 'Saved'}
        </button>
      </header>
      <div className="card">
        <div className="form-grid">
          {PROFILE_FIELDS.map((f) => (
            <Field
              key={f.key}
              f={f}
              value={val[f.key]}
              onChange={(v) => {
                setDirty(true)
                setVal((cur) => ({ ...cur, [f.key]: v }))
              }}
            />
          ))}
        </div>
      </div>
    </form>
  )
}
