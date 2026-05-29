import { useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Key, ArrowUpFromLine, ArrowDownToLine, ScrollText, LogOut } from 'lucide-react'
import { supabase } from '../supabase'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/nokler', label: 'Nøkler', icon: Key },
  { to: '/utlan', label: 'Lån ut nøkkel', icon: ArrowUpFromLine },
  { to: '/innlevering', label: 'Innlevering', icon: ArrowDownToLine },
  { to: '/logg', label: 'Utlånslogg', icon: ScrollText },
]

export default function Layout({ session, children }) {
  const location = useLocation()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header style={{
        background: 'var(--primary)',
        position: 'sticky', top: 0, zIndex: 100,
        boxShadow: '0 2px 8px rgba(0,0,0,.15)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '0 24px', height: 54 }}>
          {/* Logo */}
          <div style={{ marginRight: 32, flexShrink: 0 }}>
            <span style={{ fontWeight: 700, fontSize: 15, color: '#fff', letterSpacing: '.3px' }}>Cetho</span>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,.5)', marginLeft: 6 }}>Nøkkelregister</span>
          </div>

          {/* Nav */}
          <nav style={{ display: 'flex', gap: 2, flex: 1, justifyContent: 'center' }}>
            {NAV.map(({ to, label, icon: Icon }) => (
              <button
                key={to}
                onClick={() => navigate(to)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 7,
                  padding: '0 14px', height: 54, border: 'none', cursor: 'pointer',
                  background: location.pathname === to ? 'rgba(255,255,255,.15)' : 'none',
                  color: location.pathname === to ? '#fff' : 'rgba(255,255,255,.7)',
                  fontSize: 13, fontWeight: 500,
                  borderBottom: location.pathname === to ? '2px solid #fff' : '2px solid transparent',
                  transition: 'background .15s, color .15s',
                }}
                onMouseEnter={e => { if (location.pathname !== to) { e.currentTarget.style.background = 'rgba(255,255,255,.08)'; e.currentTarget.style.color = '#fff' } }}
                onMouseLeave={e => { if (location.pathname !== to) { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'rgba(255,255,255,.7)' } }}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </nav>

          {/* Bruker + logg ut */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,.45)' }}>{session.user.email}</span>
            <button
              onClick={handleLogout}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 12px', border: '1px solid rgba(255,255,255,.2)',
                borderRadius: 6, background: 'none', color: 'rgba(255,255,255,.75)',
                fontSize: 12, cursor: 'pointer', transition: 'background .15s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.1)'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}
            >
              <LogOut size={13} /> Logg ut
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1, padding: 24, background: 'var(--bg)' }}>
        {children}
      </main>
    </div>
  )
}
