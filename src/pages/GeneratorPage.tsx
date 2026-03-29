import React, { useState, useEffect, useRef } from 'react'
import { useSearch, useNavigate } from '@tanstack/react-router'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mail, Clipboard, X, Copy, Check, FolderPlus,
  ChevronDown, Plus, Zap, Search, Info,
} from 'lucide-react'
import { generateAliases, isValidGmail, normalizeGmail, formatAliasCount, getAliasCount } from '@/lib/gmail'
import { useProjects } from '@/hooks/useProjects'
import { copyToClipboard } from '@/lib/utils'
import { CopyButton } from '@/components/CopyButton'
import { toast } from '@/components/ui/Toast'
import type { Project } from '@/types'

function AliasDisplay({ alias }: { alias: string }) {
  const parts = alias.split(/(\.|@)/)
  return (
    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13.5px', letterSpacing: '-0.01em' }}>
      {parts.map((part, i) => {
        if (part === '.') {
          return (
            <span key={i} style={{ color: 'hsl(var(--primary))', fontWeight: 700, fontSize: '16px' }}>
              ·
            </span>
          )
        }
        if (part === '@') return <span key={i} style={{ color: 'hsl(var(--muted-foreground))' }}>@</span>
        if (part === 'gmail.com') return <span key={i} style={{ color: 'hsl(var(--muted-foreground))' }}>{part}</span>
        return <span key={i} style={{ color: 'hsl(var(--foreground))' }}>{part}</span>
      })}
    </span>
  )
}

interface AddToProjectModalProps {
  alias: string
  mainEmail: string
  projects: Project[]
  onSave: (projectId: string) => void
  onCreateAndSave: (name: string, domain: string) => void
  onClose: () => void
}

function AddToProjectModal({ alias, mainEmail, projects, onSave, onCreateAndSave, onClose }: AddToProjectModalProps) {
  const [mode, setMode] = useState<'pick' | 'create'>(projects.length > 0 ? 'pick' : 'create')
  const [selectedId, setSelectedId] = useState(projects[0]?.id ?? '')
  const [newName, setNewName] = useState('')
  const [newDomain, setNewDomain] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (mode === 'pick') {
      if (!selectedId) return
      onSave(selectedId)
    } else {
      if (!newName.trim()) return
      onCreateAndSave(newName.trim(), newDomain.trim())
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 9000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)',
        padding: '16px',
      }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 16 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="glass-card"
        style={{ width: '100%', maxWidth: '420px', padding: '24px', boxShadow: '0 24px 64px rgba(0,0,0,0.18)' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 650, letterSpacing: '-0.02em', color: 'hsl(var(--foreground))' }}>
              Save to Project
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'hsl(var(--muted-foreground))', fontFamily: 'var(--font-mono)' }}>
              {alias}
            </p>
          </div>
          <button onClick={onClose} className="btn-premium btn-ghost" style={{ width: 32, height: 32, padding: 0, borderRadius: 8 }}>
            <X size={15} />
          </button>
        </div>

        <div style={{
          display: 'flex', gap: '2px', padding: '3px',
          background: 'hsl(var(--secondary))', borderRadius: 10, marginBottom: '20px',
        }}>
          {[
            { key: 'pick', label: 'Existing Project', disabled: projects.length === 0 },
            { key: 'create', label: 'New Project', disabled: false },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => !tab.disabled && setMode(tab.key as 'pick' | 'create')}
              disabled={tab.disabled}
              style={{
                flex: 1, padding: '6px 12px', borderRadius: 8, border: 'none',
                cursor: tab.disabled ? 'not-allowed' : 'pointer',
                fontSize: '13px', fontWeight: mode === tab.key ? 600 : 450,
                fontFamily: 'var(--font-sans)',
                background: mode === tab.key ? 'hsl(var(--card))' : 'transparent',
                color: tab.disabled ? 'hsl(var(--muted-foreground) / 0.4)' : mode === tab.key ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground))',
                boxShadow: mode === tab.key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 180ms ease',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {mode === 'pick' ? (
            <div style={{ position: 'relative' }}>
              <select
                value={selectedId}
                onChange={e => setSelectedId(e.target.value)}
                style={{
                  width: '100%', height: 44, padding: '0 36px 0 14px',
                  border: '1.5px solid hsl(var(--border))', borderRadius: 10,
                  background: 'hsl(var(--card))', color: 'hsl(var(--foreground))',
                  fontSize: '14px', fontFamily: 'var(--font-sans)',
                  appearance: 'none', cursor: 'pointer', outline: 'none',
                }}
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name}{p.domain ? ` (${p.domain})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))', pointerEvents: 'none' }} />
            </div>
          ) : (
            <>
              <input className="input-premium" placeholder="Project name (e.g. Social Media)" value={newName} onChange={e => setNewName(e.target.value)} style={{ paddingLeft: 14, paddingRight: 14 }} autoFocus />
              <input className="input-premium" placeholder="Domain (optional, e.g. twitter.com)" value={newDomain} onChange={e => setNewDomain(e.target.value)} style={{ paddingLeft: 14, paddingRight: 14 }} />
            </>
          )}

          <div style={{ display: 'flex', gap: '8px', marginTop: 4 }}>
            <button type="button" onClick={onClose} className="btn-premium btn-outline" style={{ flex: 1 }}>Cancel</button>
            <button type="submit" className="btn-premium btn-primary" style={{ flex: 1 }} disabled={mode === 'pick' ? !selectedId : !newName.trim()}>
              <FolderPlus size={14} />
              Save Alias
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

interface AliasRowProps {
  alias: string
  index: number
  onSaveToProject: (alias: string) => void
}

function AliasRow({ alias, index, onSaveToProject }: AliasRowProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy(e: React.MouseEvent) {
    e.stopPropagation()
    const ok = await copyToClipboard(alias)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(index * 0.018, 0.3), duration: 0.25, ease: 'easeOut' }}
      className="alias-row"
    >
      <span style={{
        minWidth: 32, textAlign: 'right', flexShrink: 0,
        fontSize: '11.5px', fontWeight: 500,
        color: 'hsl(var(--muted-foreground) / 0.55)',
        fontFamily: 'var(--font-mono)', letterSpacing: '-0.01em',
        userSelect: 'none',
      }}>
        {index + 1}
      </span>

      <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
        <AliasDisplay alias={alias} />
      </div>

      <div className="row-actions" style={{ flexShrink: 0, display: 'flex', gap: 3 }}>
        <button onClick={() => onSaveToProject(alias)} className="copy-btn" title="Save to project" style={{ width: 29, height: 29 }}>
          <FolderPlus size={13} />
        </button>
        <button onClick={handleCopy} className={`copy-btn ${copied ? 'copied' : ''}`} title={copied ? 'Copied!' : 'Copy'} style={{ width: 29, height: 29 }}>
          {copied ? <Check size={13} className="animate-copy-pop" /> : <Copy size={13} />}
        </button>
      </div>
    </motion.div>
  )
}

export function GeneratorPage() {
  const search = useSearch({ strict: false }) as { email?: string }
  const navigate = useNavigate()
  const { projects, addAliasToProject, createProject } = useProjects()

  const [email, setEmail] = useState(search.email ?? '')
  const [aliases, setAliases] = useState<string[]>([])
  const [isValid, setIsValid] = useState<boolean | null>(null)
  const [filter, setFilter] = useState('')
  const [saveTarget, setSaveTarget] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const val = email.trim()
    if (!val) { setAliases([]); setIsValid(null); return }
    if (isValidGmail(val)) { setIsValid(true); setAliases(generateAliases(val)) }
    else { setIsValid(false); setAliases([]) }
  }, [email])

  useEffect(() => {
    const val = email.trim()
    navigate({ to: '/', search: val ? { email: val } : {}, replace: true } as never)
  }, [email, navigate])

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText()
      setEmail(text.trim())
    } catch { inputRef.current?.focus() }
  }

  async function handleCopyAll() {
    if (!aliases.length) return
    const ok = await copyToClipboard(aliases.join('\n'))
    if (ok) toast.success(`Copied ${aliases.length} aliases`)
  }

  function handleModalSave(projectId: string) {
    if (!saveTarget) return
    addAliasToProject(projectId, { alias: saveTarget, mainEmail: normalizeGmail(email) })
    toast.success('Alias saved to project!')
    setSaveTarget(null)
  }

  function handleCreateAndSave(name: string, domain: string) {
    if (!saveTarget) return
    const project = createProject(name, domain)
    addAliasToProject(project.id, { alias: saveTarget, mainEmail: normalizeGmail(email) })
    toast.success(`Alias saved to "${name}"`)
    setSaveTarget(null)
  }

  const filteredAliases = filter ? aliases.filter(a => a.includes(filter.toLowerCase())) : aliases
  const aliasCount = email && isValidGmail(email) ? getAliasCount(email) : 0
  const showFilter = aliases.length > 10

  return (
    <main style={{ maxWidth: 700, margin: '0 auto', padding: '60px 24px 100px' }}>
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
        style={{ textAlign: 'center', marginBottom: 52 }}
      >
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '6px 14px', borderRadius: 999, marginBottom: 24,
          background: 'hsl(var(--primary) / 0.07)', border: '1px solid hsl(var(--primary) / 0.15)',
        }}>
          <Zap size={12} style={{ color: 'hsl(var(--primary))' }} />
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'hsl(var(--primary))' }}>
            Gmail Dot Alias Generator
          </span>
        </div>

        <h1 style={{
          margin: 0, fontSize: 'clamp(32px, 5vw, 52px)',
          fontWeight: 750, letterSpacing: '-0.04em', lineHeight: 1.1,
          color: 'hsl(var(--foreground))',
        }}>
          One Gmail,{' '}
          <span style={{
            background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(221 80% 65%))',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
          }}>
            infinite aliases
          </span>
        </h1>

        <p style={{
          margin: '18px auto 0', fontSize: '16.5px', lineHeight: 1.7,
          color: 'hsl(var(--muted-foreground))', maxWidth: 440,
        }}>
          Gmail ignores dots in addresses — generate every possible variation and track them per site.
        </p>
      </motion.div>

      {/* Generator card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
        className="glass-card"
        style={{ padding: '32px', marginBottom: 20 }}
      >
        {/* Email Input */}
        <div style={{ position: 'relative', marginBottom: 18 }}>
          <div style={{
            position: 'absolute', left: 18, top: '50%', transform: 'translateY(-50%)',
            color: isValid === true ? 'hsl(var(--primary))' : isValid === false ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground))',
            pointerEvents: 'none', transition: 'color 200ms ease',
          }}>
            <Mail size={16} />
          </div>

          <input
            ref={inputRef}
            className={`input-premium${isValid === false ? ' error' : ''}`}
            style={{ paddingLeft: 50, paddingRight: 88, fontSize: '15.5px' }}
            type="email"
            placeholder="yourname@gmail.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoFocus
            autoComplete="off"
            spellCheck={false}
          />

          <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', display: 'flex', gap: 5, alignItems: 'center' }}>
            {email && (
              <button onClick={() => setEmail('')} className="copy-btn" title="Clear" style={{ width: 28, height: 28, borderRadius: 8 }}>
                <X size={13} />
              </button>
            )}
            <button onClick={handlePaste} className="copy-btn" title="Paste from clipboard" style={{ width: 28, height: 28, borderRadius: 8 }}>
              <Clipboard size={13} />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {isValid === false && email.trim() && (
            <motion.p key="error" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              style={{ margin: '0 0 16px', fontSize: '12.5px', fontWeight: 500, color: 'hsl(var(--destructive))', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Info size={12} />
              Please enter a valid Gmail address (e.g. name@gmail.com)
            </motion.p>
          )}
          {isValid === true && (
            <motion.div key="stats" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))' }}>
                Found{' '}
                <strong style={{ color: 'hsl(var(--primary))' }}>{formatAliasCount(aliasCount)}</strong>
                {' '}— all deliver to the same inbox
              </span>
              <button onClick={handleCopyAll} className="btn-premium btn-outline" style={{ height: 36, padding: '0 16px', fontSize: '13px' }}>
                <Copy size={12} />
                Copy All
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {showFilter && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ position: 'relative', marginBottom: 12 }}>
            <Search size={13} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))', pointerEvents: 'none' }} />
            <input
              style={{
                width: '100%', height: 36, paddingLeft: 34, paddingRight: 12,
                border: '1px solid hsl(var(--border))', borderRadius: 8,
                background: 'hsl(var(--secondary))', color: 'hsl(var(--foreground))',
                fontSize: '13px', fontFamily: 'var(--font-sans)', outline: 'none', boxSizing: 'border-box',
              }}
              placeholder={`Filter ${aliases.length} aliases…`}
              value={filter}
              onChange={e => setFilter(e.target.value)}
            />
          </motion.div>
        )}

        <AnimatePresence>
          {filteredAliases.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{
                maxHeight: '440px', overflowY: 'auto',
                borderRadius: 14, border: '1px solid hsl(var(--border))',
                background: 'hsl(var(--card) / 0.55)',
                marginTop: 4,
              }}
              className="scrollbar-thin"
            >
              {filteredAliases.map((alias, i) => (
                <AliasRow key={alias} alias={alias} index={i} onSaveToProject={setSaveTarget} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {!email.trim() && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center', padding: '40px 20px 28px', color: 'hsl(var(--muted-foreground))' }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: 'hsl(var(--primary) / 0.08)', border: '1px solid hsl(var(--primary) / 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <Mail size={22} style={{ color: 'hsl(var(--primary) / 0.55)' }} />
            </div>
            <p style={{ margin: '0 auto', fontSize: '14px', maxWidth: 320, lineHeight: 1.6 }}>
              Enter a Gmail address above to instantly generate all dot alias variations
            </p>
          </motion.div>
        )}

        {!email.trim() && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            style={{
              marginTop: 16, padding: '14px 18px',
              background: 'hsl(var(--primary) / 0.04)', border: '1px solid hsl(var(--primary) / 0.10)',
              borderRadius: 12, display: 'flex', gap: 11,
            }}
          >
            <Info size={14} style={{ color: 'hsl(var(--primary))', flexShrink: 0, marginTop: 1 }} />
            <p style={{ margin: 0, fontSize: '12.5px', color: 'hsl(var(--muted-foreground))', lineHeight: 1.6 }}>
              <strong style={{ color: 'hsl(var(--foreground))' }}>How it works:</strong>{' '}
              Gmail treats dots as invisible — so{' '}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>j.ohn@gmail.com</span> and{' '}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>john@gmail.com</span> are the same inbox.
              Use different aliases per website to track sign-ups and identify spam sources.
            </p>
          </motion.div>
        )}
      </motion.div>

      <AnimatePresence>
        {saveTarget && (
          <AddToProjectModal
            alias={saveTarget}
            mainEmail={normalizeGmail(email)}
            projects={projects}
            onSave={handleModalSave}
            onCreateAndSave={handleCreateAndSave}
            onClose={() => setSaveTarget(null)}
          />
        )}
      </AnimatePresence>
    </main>
  )
}
