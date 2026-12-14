import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import Icon from './Icon'

/* ── toasts ──────────────────────────────────────────────── */
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((msg, type = 'ok') => {
    const id = Math.random()
    setItems((t) => [...t, { id, msg, type }])
    setTimeout(() => setItems((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast is-${t.type}`}>
            <span><Icon name={t.type === 'ok' ? 'check' : 'alert'} size={13} stroke={3} /></span>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ── confirm dialog ──────────────────────────────────────── */
const ConfirmCtx = createContext(async () => false)
export const useConfirm = () => useContext(ConfirmCtx)

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null)
  const ask = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setState({ ...opts, resolve })
      }),
    [],
  )
  const close = (v) => {
    state?.resolve(v)
    setState(null)
  }
  useEffect(() => {
    if (!state) return
    const k = (e) => e.key === 'Escape' && close(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {state && (
        <div className="modal-bg" onClick={() => close(false)}>
          <div className="modal" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{state.title}</h3>
            {state.text && <p>{state.text}</p>}
            <div className="modal-actions">
              <button className="btn" onClick={() => close(false)} autoFocus>
                Cancel
              </button>
              <button className={`btn ${state.danger ? 'btn-danger' : 'btn-pink'}`} onClick={() => close(true)}>
                {state.ok || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  )
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="spinner" role="status">
      <span className="spin-disc" />
      {label}…
    </div>
  )
}

export function Empty({ children, action }) {
  return (
    <div className="empty">
      <span className="spin-disc still" />
      <p>{children}</p>
      {action}
    </div>
  )
}

/** the RA monogram */
export function Logo({ size = 34 }) {
  return (
    <svg viewBox="0 0 150 120" height={size} className="logo" aria-label="Reem Ahmed">
      <g fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21 V97" />
        <circle cx="50" cy="40" r="22" />
        <path d="M52 64 L72 97 L104 14 L136 97" />
      </g>
      <path className="lg-shine" d="M50 18 A22 22 0 0 1 70.67 32.48" fill="none" stroke="var(--pink)" strokeWidth="18" />
      <circle cx="50" cy="40" r="5" fill="var(--pink)" />
      <path d="M88 70 H120" stroke="var(--pink)" strokeWidth="11" strokeLinecap="round" />
    </svg>
  )
}
