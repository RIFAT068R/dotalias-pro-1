import React, { useState, useMemo } from 'react'
import { useParams, useNavigate } from '@tanstack/react-router'
import {
  ArrowLeft, Search, Plus, Eye, EyeOff, Trash2,
  Globe, Edit3, Check, X, ChevronDown,
  ShieldAlert
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useProjects } from '../hooks/useProjects'
import { StatusBadge } from '../components/StatusBadge'
import { CopyButton } from '../components/CopyButton'
import { toast } from '../components/ui/Toast'
import type { SavedAlias, AliasStatus } from '../types'

const STATUS_OPTIONS: AliasStatus[] = ['unused', 'created', 'active', 'disabled']

// Masked password cell
function PasswordCell({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  if (editing) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <input
          type={show ? 'text' : 'password'}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          style={{ width: '120px', height: '28px', padding: '0 8px', border: '1.5px solid hsl(var(--primary) / 0.4)', borderRadius: '6px', fontSize: '12px', fontFamily: 'var(--font-mono)', background: 'hsl(var(--card))', color: 'hsl(var(--foreground))', outline: 'none' }}
          autoFocus
          onKeyDown={e => {
            if (e.key === 'Enter') { onChange(draft); setEditing(false) }
            if (e.key === 'Escape') { setDraft(value); setEditing(false) }
          }}
        />
        <button className="copy-btn" onClick={() => { onChange(draft); setEditing(false) }}><Check size={12} /></button>
        <button className="copy-btn" onClick={() => { setDraft(value); setEditing(false) }}><X size={12} /></button>
      </div>
    )
  }

  if (!value) {
    return (
      <button className="copy-btn" onClick={() => setEditing(true)} title="Add password" style={{ fontSize: '11px', width: 'auto', padding: '0 8px' }}>
        <Plus size={12} />
      </button>
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', letterSpacing: show ? 'normal' : '2px' }}>
        {show ? value : '••••••••'}
      </span>
      <button className="copy-btn" onClick={() => setShow(!show)} title={show ? 'Hide' : 'Show'}>{show ? <EyeOff size={12} /> : <Eye size={12} />}</button>
      {show && <CopyButton text={value} size="sm" />}
      <button className="copy-btn" onClick={() => setEditing(true)}><Edit3 size={12} /></button>
    </div>
  )
}

// Editable text cell
function EditableCell({ value, onChange, placeholder = '—' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  if (editing) {
    return (
      <input
        value={draft}
        onChange={e => setDraft(e.target.value)}
        style={{ width: '120px', height: '26px', padding: '0 8px', border: '1.5px solid hsl(var(--primary) / 0.4)', borderRadius: '6px', fontSize: '12px', fontFamily: 'var(--font-sans)', background: 'hsl(var(--card))', color: 'hsl(var(--foreground))', outline: 'none' }}
        autoFocus
        onBlur={() => { onChange(draft); setEditing(false) }}
        onKeyDown={e => {
          if (e.key === 'Enter') { onChange(draft); setEditing(false) }
          if (e.key === 'Escape') { setDraft(value); setEditing(false) }
        }}
      />
    )
  }

  return (
    <span
      onClick={() => setEditing(true)}
      style={{ fontSize: '12.5px', color: value ? 'hsl(var(--foreground))' : 'hsl(var(--muted-foreground) / 0.5)', cursor: 'pointer', padding: '2px 4px', borderRadius: '4px', display: 'inline-block' }}
      title="Click to edit"
    >
      {value || placeholder}
    </span>
  )
}

// Status selector cell
function StatusCell({ status, onChange }: { status: AliasStatus; onChange: (s: AliasStatus) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
        <StatusBadge status={status} />
        <ChevronDown size={10} style={{ color: 'hsl(var(--muted-foreground))' }} />
      </button>
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 50, marginTop: '4px', background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '10px', padding: '4px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', minWidth: '120px' }}>
            {STATUS_OPTIONS.map(s => (
              <button key={s} onClick={() => { onChange(s); setOpen(false) }} style={{ display: 'flex', alignItems: 'center', width: '100%', padding: '6px 8px', border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: '7px' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'hsl(var(--accent))'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
              >
                <StatusBadge status={s} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function ProjectDetailPage() {
  const { id } = useParams({ from: '/projects/$id' })
  const navigate = useNavigate()
  const { projects, updateAlias, deleteAlias } = useProjects()
  const [searchQuery, setSearchQuery] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const project = projects.find(p => p.id === id)

  if (!project) {
    return (
      <div style={{ padding: '80px 16px', textAlign: 'center' }}>
        <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '15px' }}>Project not found.</p>
        <button className="btn-premium btn-primary" onClick={() => navigate({ to: '/projects' })} style={{ marginTop: '16px' }}>
          <ArrowLeft size={14} /> Back to Projects
        </button>
      </div>
    )
  }

  const filteredAliases = useMemo(() =>
    project.aliases.filter(a =>
      a.alias.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.notes.toLowerCase().includes(searchQuery.toLowerCase())
    ), [project.aliases, searchQuery])

  const handleUpdate = (aliasId: string, updates: Partial<SavedAlias>) => {
    updateAlias(id, aliasId, updates)
  }

  const handleDelete = (aliasId: string) => {
    if (deleteConfirm === aliasId) {
      deleteAlias(id, aliasId)
      toast.success('Alias removed')
      setDeleteConfirm(null)
    } else {
      setDeleteConfirm(aliasId)
    }
  }

  return (
    <div style={{ padding: '40px 20px 96px', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Back + header */}
      <div style={{ marginBottom: '28px' }} className="animate-slide-up">
        <button className="btn-premium btn-ghost" onClick={() => navigate({ to: '/projects' })} style={{ marginBottom: '16px', fontSize: '13px' }}>
          <ArrowLeft size={14} /> Projects
        </button>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: '30px', fontWeight: 750, letterSpacing: '-0.04em', margin: '0 0 4px', color: 'hsl(var(--foreground))' }}>
              {project.name}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Globe size={13} style={{ color: 'hsl(var(--muted-foreground))' }} />
              <span style={{ fontSize: '13.5px', color: 'hsl(var(--muted-foreground))' }}>{project.domain}</span>
              <span style={{ color: 'hsl(var(--border))', margin: '0 2px' }}>·</span>
              <span style={{ fontSize: '13.5px', color: 'hsl(var(--muted-foreground))' }}>{project.aliases.length} aliases</span>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy note */}
      <div className="animate-fade-in" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', borderRadius: '10px', background: 'hsl(221 70% 48% / 0.06)', border: '1px solid hsl(221 70% 48% / 0.15)', marginBottom: '24px' }}>
        <ShieldAlert size={15} style={{ color: 'hsl(var(--primary))', flexShrink: 0, marginTop: '1px' }} />
        <p style={{ fontSize: '12.5px', color: 'hsl(var(--muted-foreground))', margin: 0, lineHeight: 1.5 }}>
          Sensitive fields like passwords are hidden by default. Data is stored locally in your browser.
        </p>
      </div>

      {/* Search */}
      {project.aliases.length > 0 && (
        <div style={{ position: 'relative', marginBottom: '16px' }}>
          <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'hsl(var(--muted-foreground))', pointerEvents: 'none' }} />
          <input
            style={{ width: '100%', maxWidth: '320px', height: '38px', paddingLeft: '34px', paddingRight: '14px', border: '1px solid hsl(var(--border))', borderRadius: '10px', background: 'hsl(var(--card))', fontSize: '13px', fontFamily: 'var(--font-sans)', color: 'hsl(var(--foreground))', outline: 'none', boxSizing: 'border-box' }}
            placeholder="Search aliases..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
      )}

      {/* Aliases table */}
      {project.aliases.length > 0 ? (
        <div className="glass-card animate-slide-up stagger-1" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid hsl(var(--border))' }}>
                  {['#', 'Alias', 'Status', 'Username', 'Password', 'Notes', 'Added', ''].map(col => (
                    <th key={col} style={{ padding: '14px 16px', textAlign: 'left', fontSize: '11px', fontWeight: 600, color: 'hsl(var(--muted-foreground))', textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap', background: 'hsl(var(--accent) / 0.5)' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredAliases.map((alias, i) => (
                  <tr key={alias.id} style={{ borderBottom: '1px solid hsl(var(--border) / 0.6)', transition: 'background 150ms ease' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'hsl(var(--accent) / 0.4)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = ''}
                  >
                    <td style={{ padding: '14px 16px', color: 'hsl(var(--muted-foreground))', fontSize: '11.5px', width: '36px' }}>{i + 1}</td>
                    <td style={{ padding: '14px 16px', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'hsl(var(--foreground))' }}>{alias.alias}</span>
                        <CopyButton text={alias.alias} size="sm" />
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <StatusCell status={alias.status} onChange={s => handleUpdate(alias.id, { status: s, accountCreated: s !== 'unused' })} />
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <EditableCell value={alias.username} onChange={v => handleUpdate(alias.id, { username: v })} placeholder="Add username" />
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <PasswordCell value={alias.password} onChange={v => handleUpdate(alias.id, { password: v })} />
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <EditableCell value={alias.notes} onChange={v => handleUpdate(alias.id, { notes: v })} placeholder="Add note" />
                    </td>
                    <td style={{ padding: '14px 16px', whiteSpace: 'nowrap', color: 'hsl(var(--muted-foreground))', fontSize: '11.5px' }}>
                      {formatDistanceToNow(new Date(alias.dateAdded), { addSuffix: true })}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {deleteConfirm === alias.id ? (
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button className="btn-premium btn-ghost" style={{ height: '26px', fontSize: '11px', padding: '0 8px' }} onClick={() => setDeleteConfirm(null)}>Cancel</button>
                          <button style={{ height: '26px', fontSize: '11px', padding: '0 8px', background: 'hsl(var(--destructive))', color: 'hsl(var(--destructive-foreground))', border: 'none', borderRadius: '7px', cursor: 'pointer' }} onClick={() => handleDelete(alias.id)}>Delete</button>
                        </div>
                      ) : (
                        <button className="copy-btn" onClick={() => handleDelete(alias.id)} title="Delete alias"><Trash2 size={13} /></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-card animate-scale-in" style={{ padding: '60px 24px', textAlign: 'center' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'hsl(var(--accent))', border: '1px solid hsl(var(--border))', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Plus size={28} style={{ color: 'hsl(var(--primary) / 0.4)' }} />
          </div>
          <h3 style={{ fontSize: '16px', fontWeight: 650, margin: '0 0 6px', letterSpacing: '-0.02em' }}>No aliases saved</h3>
          <p style={{ fontSize: '13.5px', color: 'hsl(var(--muted-foreground))', margin: '0 0 24px', maxWidth: '300px', marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>
            Go to the Generator, generate aliases, and click the save button to add them here.
          </p>
          <button className="btn-premium btn-primary" onClick={() => navigate({ to: '/' })}>
            <ArrowLeft size={14} /> Go to Generator
          </button>
        </div>
      )}
    </div>
  )
}
