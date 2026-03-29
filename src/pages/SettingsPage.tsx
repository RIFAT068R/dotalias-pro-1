import React, { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield, Download, Upload, Trash2, X, Check,
  AlertTriangle, Info, Database, FileJson,
} from 'lucide-react'
import { getSettings, saveSettings, exportData, importData, clearAllData } from '@/lib/storage'
import { toast } from '@/components/ui/Toast'
import type { AppSettings } from '@/types'

function ToggleSwitch({ checked, onChange, label, description }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; description?: string
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 16, width: '100%', padding: '14px 18px',
        background: 'transparent', border: 'none', cursor: 'pointer',
        borderRadius: 12, transition: 'background 150ms ease', textAlign: 'left',
      }}
      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'hsl(var(--accent))' }}
      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
    >
      <div>
        <div style={{ fontSize: '14px', fontWeight: 550, color: 'hsl(var(--foreground))' }}>{label}</div>
        {description && <div style={{ fontSize: '12.5px', color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>{description}</div>}
      </div>
      <div style={{
        width: 44, height: 24, borderRadius: 999, flexShrink: 0, position: 'relative',
        background: checked ? 'hsl(var(--primary))' : 'hsl(var(--border))',
        transition: 'background 200ms ease',
        boxShadow: checked ? '0 0 0 3px hsl(var(--primary) / 0.12)' : 'none',
      }}>
        <div style={{
          position: 'absolute', top: 2, width: 20, height: 20, borderRadius: '50%',
          background: 'hsl(var(--primary-foreground))',
          transition: 'transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          transform: checked ? 'translateX(22px)' : 'translateX(2px)',
          boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
        }} />
      </div>
    </button>
  )
}

function Section({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card" style={{ overflow: 'hidden' }}>
      <div style={{ padding: '16px 18px 14px', borderBottom: '1px solid hsl(var(--border))', display: 'flex', alignItems: 'center', gap: 9 }}>
        <div style={{
          width: 30, height: 30, borderRadius: 8,
          background: 'hsl(var(--primary) / 0.1)', border: '1px solid hsl(var(--primary) / 0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={14} style={{ color: 'hsl(var(--primary))' }} />
        </div>
        <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 650, color: 'hsl(var(--foreground))' }}>{title}</h2>
      </div>
      <div>{children}</div>
    </motion.div>
  )
}

function DangerAction({ label, description, icon: Icon, onConfirm }: {
  label: string; description: string; icon: React.ElementType; onConfirm: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '14px 18px', flexWrap: 'wrap' }}>
      <div>
        <div style={{ fontSize: '14px', fontWeight: 550, color: 'hsl(var(--foreground))' }}>{label}</div>
        <div style={{ fontSize: '12.5px', color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>{description}</div>
      </div>
      <AnimatePresence mode="wait">
        {confirming ? (
          <motion.div key="confirm" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setConfirming(false)} className="btn-premium btn-ghost" style={{ height: 34, fontSize: '12.5px' }}>
              <X size={13} /> Cancel
            </button>
            <button onClick={() => { onConfirm(); setConfirming(false) }} className="btn-premium"
              style={{ height: 34, fontSize: '12.5px', background: 'hsl(var(--destructive))', color: 'hsl(var(--destructive-foreground))' }}>
              <Check size={13} /> Confirm
            </button>
          </motion.div>
        ) : (
          <motion.button key="action" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setConfirming(true)} className="btn-premium btn-outline"
            style={{ height: 34, fontSize: '12.5px', color: 'hsl(var(--destructive))', borderColor: 'hsl(var(--destructive) / 0.3)' }}>
            <Icon size={13} />
            {label}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(() => getSettings())
  const importRef = useRef<HTMLInputElement>(null)

  function handleToggle(key: keyof AppSettings, value: boolean) {
    const updated = { ...settings, [key]: value }
    setSettings(updated)
    saveSettings(updated)
    toast.success('Settings saved')
  }

  function handleExport() {
    const json = exportData()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dotalias-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Data exported successfully')
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      const json = ev.target?.result as string
      const result = importData(json)
      if (result.success) {
        toast.success('Data imported — reloading…')
        setTimeout(() => window.location.reload(), 1500)
      } else {
        toast.error(`Import failed: ${result.error}`)
      }
    }
    reader.readAsText(file)
    if (importRef.current) importRef.current.value = ''
  }

  function handleClearAll() {
    clearAllData()
    toast.success('All data cleared')
    setTimeout(() => window.location.reload(), 1000)
  }

  return (
    <main style={{ maxWidth: 620, margin: '0 auto', padding: '48px 20px 80px' }}>
      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }} style={{ marginBottom: 36 }}>
        <h1 style={{ margin: 0, fontSize: 'clamp(24px, 4vw, 36px)', fontWeight: 750, letterSpacing: '-0.04em', color: 'hsl(var(--foreground))' }}>
          Settings
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: '14.5px', color: 'hsl(var(--muted-foreground))' }}>
          Configure DotAlias Pro to your preferences.
        </p>
      </motion.div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Section title="Privacy" icon={Shield}>
            <ToggleSwitch
              checked={settings.localOnlyMode}
              onChange={v => handleToggle('localOnlyMode', v)}
              label="Local-only mode"
              description="Disables any network features. All data stays in your browser."
            />
            <div style={{ padding: '0 18px 14px' }}>
              <div style={{ padding: '10px 13px', borderRadius: 9, background: 'hsl(var(--primary) / 0.05)', border: '1px solid hsl(var(--primary) / 0.12)', display: 'flex', gap: 9 }}>
                <Info size={13} style={{ color: 'hsl(var(--primary))', flexShrink: 0, marginTop: 1 }} />
                <p style={{ margin: 0, fontSize: '12px', color: 'hsl(var(--muted-foreground))', lineHeight: 1.6 }}>
                  DotAlias Pro stores all data locally in your browser. No data is sent to any server.
                  Your aliases, passwords, and project data are yours alone.
                </p>
              </div>
            </div>
          </Section>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Section title="Data Management" icon={Database}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '14px 18px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 550, color: 'hsl(var(--foreground))' }}>Export Data</div>
                <div style={{ fontSize: '12.5px', color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>
                  Download all your projects and aliases as a JSON backup file.
                </div>
              </div>
              <button onClick={handleExport} className="btn-premium btn-outline" style={{ height: 34, fontSize: '12.5px', flexShrink: 0 }}>
                <Download size={13} /> Export JSON
              </button>
            </div>
            <div style={{ height: 1, background: 'hsl(var(--border))', margin: '0 18px' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '14px 18px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 550, color: 'hsl(var(--foreground))' }}>Import Data</div>
                <div style={{ fontSize: '12.5px', color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>
                  Restore from a previously exported JSON backup. This will merge with existing data.
                </div>
              </div>
              <div>
                <input ref={importRef} type="file" accept=".json,application/json" onChange={handleImport} style={{ display: 'none' }} />
                <button onClick={() => importRef.current?.click()} className="btn-premium btn-outline" style={{ height: 34, fontSize: '12.5px' }}>
                  <Upload size={13} /> Import JSON
                </button>
              </div>
            </div>
          </Section>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div className="glass-card" style={{ overflow: 'hidden', border: '1px solid hsl(var(--destructive) / 0.25)' }}>
            <div style={{ padding: '16px 18px 14px', borderBottom: '1px solid hsl(var(--destructive) / 0.15)', display: 'flex', alignItems: 'center', gap: 9 }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: 'hsl(var(--destructive) / 0.1)', border: '1px solid hsl(var(--destructive) / 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={14} style={{ color: 'hsl(var(--destructive))' }} />
              </div>
              <h2 style={{ margin: 0, fontSize: '14px', fontWeight: 650, color: 'hsl(var(--destructive))' }}>Danger Zone</h2>
            </div>
            <DangerAction
              label="Clear All Data"
              description="Permanently delete all projects, aliases, and settings. This action cannot be undone."
              icon={Trash2}
              onConfirm={handleClearAll}
            />
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Section title="About" icon={FileJson}>
            <div style={{ padding: '14px 18px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  ['App', 'DotAlias Pro'],
                  ['Version', '1.0.0'],
                  ['Storage', 'localStorage (browser)'],
                  ['Framework', 'React + Vite + TypeScript'],
                ].map(([key, val]) => (
                  <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))' }}>{key}</span>
                    <span style={{ fontSize: '13px', fontWeight: 500, color: 'hsl(var(--foreground))', fontFamily: 'var(--font-mono)' }}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </Section>
        </motion.div>
      </div>
    </main>
  )
}
