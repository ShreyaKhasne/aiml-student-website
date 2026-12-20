import { ReactNode, useState } from 'react'
import { LucideIcon, Bell, ChevronDown, LogOut, Menu, Settings, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'

export type RoleNavItem = { label: string; icon: LucideIcon; path: string }

type Props = {
  title: string
  role: 'Admin' | 'Student'
  name: string
  initials: string
  navigation: RoleNavItem[]
  children: ReactNode
}

export default function RoleLayout({ title, role, name, initials, navigation, children }: Props) {
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <img src="/sanjivani-logo.svg" alt="" />
          <div><strong>Sanjivani</strong><span>University</span></div>
          <button className="close-sidebar" onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
        </div>
        <nav>
          {navigation.map(({ label, icon: Icon, path }) => (
            <button key={label} className={location.pathname === path ? 'active' : ''} onClick={() => { navigate(path); setOpen(false) }}>
              <Icon size={18} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button><Bell size={18} /><span>Notifications</span><b>3</b></button>
          <button><Settings size={18} /><span>Settings</span></button>
          <button onClick={() => navigate('/login')}><LogOut size={18} /><span>Logout</span></button>
        </div>
      </aside>
      {open && <button className="sidebar-overlay" onClick={() => setOpen(false)} aria-label="Close navigation" />}
      <section className="app-main">
        <header className="topbar">
          <button className="menu-button" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <h1>{title}</h1>
          <div className="topbar-actions">
            <button className="icon-button" aria-label="Notifications"><Bell size={20} /><span /></button>
            <div className="profile-wrap">
              <button className="profile-button" onClick={() => setProfileOpen(!profileOpen)}>
                <div className="avatar">{initials}</div>
                <div className="profile-name"><strong>{name}</strong><span>{role}</span></div>
                <ChevronDown size={16} />
              </button>
              {profileOpen && <div className="profile-menu"><button>Profile</button><button onClick={() => navigate('/login')}>Logout</button></div>}
            </div>
          </div>
        </header>
        <main className="dashboard-content">{children}</main>
      </section>
    </div>
  )
}
