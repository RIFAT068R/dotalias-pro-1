import React from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { Zap, FolderOpen, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/', label: 'Generator', icon: Zap, exact: true },
  { to: '/projects', label: 'Projects', icon: FolderOpen, exact: false },
  { to: '/settings', label: 'Settings', icon: Settings, exact: false },
]

export function Navbar() {
  const location = useLocation()

  function isActive(to: string, exact: boolean) {
    if (exact) return location.pathname === to
    return location.pathname.startsWith(to)
  }

  return (
    <header
      className="glass-nav"
      style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 32px',
      }}
    >
      {/* Logo */}
      <Link
        to="/"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '9px',
          textDecoration: 'none',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            width: 34,
              height: 34,
              borderRadius: 10,
              background: 'hsl(var(--primary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 10px hsl(var(--primary) / 0.32), inset 0 1px 0 rgba(255,255,255,0.2)',
          }}
        >
          <Zap size={16} style={{ color: 'hsl(var(--primary-foreground))' }} />
        </div>
        <span
          style={{
            fontSize: '16.5px',
            fontWeight: 680,
            letterSpacing: '-0.025em',
            color: 'hsl(var(--foreground))',
          }}
        >
          DotAlias
          <span style={{ color: 'hsl(var(--primary))' }}> Pro</span>
        </span>
      </Link>

      {/* Center pill nav */}
      <nav
        style={{
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '2px',
          background: 'hsl(var(--secondary) / 0.9)',
          border: '1px solid hsl(var(--border))',
          borderRadius: '999px',
          padding: '3px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.7)',
        }}
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon, exact }) => {
          const active = isActive(to, exact)
          return (
            <Link
              key={to}
              to={to}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 17px',
                borderRadius: '999px',
                fontSize: '13.5px',
                fontWeight: active ? 600 : 450,
                letterSpacing: '-0.01em',
                textDecoration: 'none',
                transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
                background: active ? 'hsl(var(--primary))' : 'transparent',
                color: active
                  ? 'hsl(var(--primary-foreground))'
                  : 'hsl(var(--muted-foreground))',
                boxShadow: active
                  ? '0 2px 8px hsl(var(--primary) / 0.28), 0 1px 3px hsl(var(--primary) / 0.18)'
                  : 'none',
              }}
              onMouseEnter={e => {
                if (!active) {
                  const el = e.currentTarget as HTMLAnchorElement
                  el.style.color = 'hsl(var(--foreground))'
                  el.style.background = 'hsl(var(--accent))'
                }
              }}
              onMouseLeave={e => {
                if (!active) {
                  const el = e.currentTarget as HTMLAnchorElement
                  el.style.color = 'hsl(var(--muted-foreground))'
                  el.style.background = 'transparent'
                }
              }}
            >
              <Icon size={13} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Right side — version badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexShrink: 0,
        }}
      >
        <span
          className={cn('badge-base badge-created')}
          style={{ fontSize: '11px', padding: '2px 8px' }}
        >
          v1.0
        </span>
      </div>
    </header>
  )
}
