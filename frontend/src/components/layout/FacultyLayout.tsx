import { ReactNode, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3, Bell, BookOpen, ChevronDown, ClipboardCheck, FileQuestion,
  LayoutDashboard, LogOut, Menu, Settings, Users, X, CalendarDays, GraduationCap,
  MonitorDot, ScrollText
} from 'lucide-react'

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/faculty/dashboard' },
  { label: 'My Subjects', icon: BookOpen, path: '/faculty/subjects' },
  { label: 'Question Bank', icon: FileQuestion, path: '/faculty/question-bank' },
  { label: 'Create Examination', icon: ClipboardCheck, path: '/faculty/create-examination' },
  { label: 'My Examinations', icon: GraduationCap, path: '/faculty/examinations' },
  { label: 'Exam Schedule', icon: CalendarDays, path: '/faculty/schedule' },
  { label: 'Student Assignments', icon: Users, path: '/faculty/assignments' },
  { label: 'Live Monitoring', icon: MonitorDot, path: '/faculty/live-monitoring' },
  { label: 'Evaluation', icon: ScrollText, path: '/faculty/evaluation' },
  { label: 'Results', icon: BarChart3, path: '/faculty/results' },
  { label: 'Reports', icon: BarChart3, path: '/faculty/reports' },
]

export default function FacultyLayout({ title, children }: { title: string; children: ReactNode }) {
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
                <div className="avatar">AP</div>
                <div className="profile-name"><strong>Dr. Anita Patel</strong><span>Faculty</span></div>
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
