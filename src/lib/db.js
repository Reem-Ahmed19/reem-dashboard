import { createClient } from '@supabase/supabase-js'
import demo from '../demo-data.json'

/*
  One small data layer with two backends:
  · SUPABASE — when .env has VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY (the real thing)
  · DEMO     — no keys: works on a copy of your site's content saved in this browser,
               so you can click around before connecting anything.
*/

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && key ? createClient(url, key) : null
export const DEMO = !supabase

// primary key column of each table
export const PK = { profile: 'id', pages: 'key' }
const pk = (t) => PK[t] || 'id'

/* ── demo backend (localStorage) ─────────────────────────── */
const LS = 'reem-dashboard-demo'
function loadDemo() {
  try {
    const raw = localStorage.getItem(LS)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore */
  }
  return structuredClone(demo)
}
let store = DEMO ? loadDemo() : null
function saveDemo() {
  try {
    localStorage.setItem(LS, JSON.stringify(store))
  } catch {
    /* storage full: keep in memory */
  }
}
export function resetDemo() {
  store = structuredClone(demo)
  saveDemo()
}
const wait = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 120))
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()))

/* ── public API ──────────────────────────────────────────── */

/** all rows, ordered */
export async function list(table, order) {
  if (DEMO) {
    const rows = [...(store[table] || [])]
    if (order) rows.sort((a, b) => (order.asc === false ? -1 : 1) * cmp(a[order.col], b[order.col]))
    return wait(rows)
  }
  let q = supabase.from(table).select('*')
  if (order) q = q.order(order.col, { ascending: order.asc !== false, nullsFirst: false })
  const { data, error } = await q
  if (error) throw error
  return data
}

export async function getOne(table, id) {
  if (DEMO) return wait((store[table] || []).find((r) => r[pk(table)] === id) || null)
  const { data, error } = await supabase.from(table).select('*').eq(pk(table), id).maybeSingle()
  if (error) throw error
  return data
}

export async function insert(table, row) {
  if (DEMO) {
    const r = { ...row }
    if (!r[pk(table)]) r[pk(table)] = uid()
    store[table] = [...(store[table] || []), r]
    saveDemo()
    return wait(r)
  }
  const { data, error } = await supabase.from(table).insert(row).select().single()
  if (error) throw error
  return data
}

export async function update(table, id, patch) {
  if (DEMO) {
    store[table] = (store[table] || []).map((r) => (r[pk(table)] === id ? { ...r, ...patch } : r))
    saveDemo()
    return wait(store[table].find((r) => r[pk(table)] === id))
  }
  const { data, error } = await supabase.from(table).update(patch).eq(pk(table), id).select().single()
  if (error) throw error
  return data
}

export async function remove(table, id) {
  if (DEMO) {
    store[table] = (store[table] || []).filter((r) => r[pk(table)] !== id)
    saveDemo()
    return wait(true)
  }
  const { error } = await supabase.from(table).delete().eq(pk(table), id)
  if (error) throw error
  return true
}

/** upload a file to the "media" bucket and return its public URL */
export async function upload(file, folder = 'uploads') {
  if (DEMO) {
    // demo: keep the file in memory only (it disappears on refresh)
    return URL.createObjectURL(file)
  }
  const ext = file.name.split('.').pop().toLowerCase()
  const safe = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)
  const path = `${folder}/${Date.now()}-${safe}.${ext}`
  const { error } = await supabase.storage.from('media').upload(path, file, { cacheControl: '31536000', upsert: false })
  if (error) throw error
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl
}

function cmp(a, b) {
  if (a == null) return 1
  if (b == null) return -1
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))
}

/* ── auth ────────────────────────────────────────────────── */
export async function getSession() {
  if (DEMO) return { user: { email: 'demo@local' } }
  const { data } = await supabase.auth.getSession()
  return data.session
}
export function onAuth(cb) {
  if (DEMO) return () => {}
  const { data } = supabase.auth.onAuthStateChange((_e, session) => cb(session))
  return () => data.subscription.unsubscribe()
}
export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}
export async function signOut() {
  if (!DEMO) await supabase.auth.signOut()
}
/** true when the signed-in user is in the admins table */
export async function checkAdmin() {
  if (DEMO) return true
  const { data, error } = await supabase.rpc('is_admin')
  if (error) return false
  return !!data
}

/** turn "/projects/x.webp" (stored relative to the website) into a full URL for previews */
export function mediaUrl(u) {
  if (!u) return ''
  if (/^(https?:|blob:|data:)/.test(u)) return u
  const site = (import.meta.env.VITE_SITE_URL || 'http://localhost:5173').replace(/\/$/, '')
  return site + (u.startsWith('/') ? u : '/' + u)
}
