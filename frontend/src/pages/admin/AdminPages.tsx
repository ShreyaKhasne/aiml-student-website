import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart3, Bell, ClipboardCheck, FileText, LayoutDashboard, Settings, ShieldCheck, Users, GraduationCap, BookOpen, CalendarDays } from 'lucide-react'
import RoleLayout from '../../components/layout/RoleLayout'
import { ScheduleItem, setSchedules, useSchedules } from '../../services/scheduleStore'

const navigation = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/admin/dashboard' },
  { label: 'User Management', icon: Users, path: '/admin/users' },
  { label: 'Faculty', icon: GraduationCap, path: '/admin/faculty' },
  { label: 'Students', icon: Users, path: '/admin/students' },
  { label: 'Subjects', icon: BookOpen, path: '/admin/subjects' },
  { label: 'Examinations', icon: ClipboardCheck, path: '/admin/examinations' },
  { label: 'Exam Schedule', icon: CalendarDays, path: '/admin/schedule' },
  { label: 'Monitoring', icon: ShieldCheck, path: '/admin/monitoring' },
  { label: 'Reports', icon: BarChart3, path: '/admin/reports' },
  { label: 'Notifications', icon: Bell, path: '/admin/notifications' },
  { label: 'Settings', icon: Settings, path: '/admin/settings' },
]

export function AdminDashboard() {
  const navigate = useNavigate()
  const stats = [
    ['Students', '1,842', Users], ['Faculty', '96', GraduationCap],
    ['Examinations', '24', ClipboardCheck], ['Reports', '18', FileText],
  ] as const
  return (
    <RoleLayout title="Admin Dashboard" role="Admin" name="Rajesh Kumar" initials="RK" navigation={navigation}>
      <section className="welcome-row"><div><p className="demo-label">Demo data — backend not connected</p><h2>University Administration</h2><p>Manage users, academics, examinations and institutional reports.</p></div></section>
      <section className="stats-grid">
        {stats.map(([label, value, Icon]) => <article className="stat-card" key={label}><div className="stat-icon"><Icon /></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>Current academic year</small></div></article>)}
      </section>
      <section className="dashboard-grid">
        <article className="panel"><div className="panel-heading"><div><h3>Institution overview</h3><p>Current portal activity</p></div></div><div className="table-wrap"><table><thead><tr><th>Area</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {[
            ['User accounts', 'Healthy'], ['Examination schedule', '3 upcoming'], ['Live monitoring', '1 active'], ['Reports', '12 ready'],
          ].map(([area, status]) => <tr key={area}><td><strong>{area}</strong></td><td>{status}</td><td><button className="text-button" onClick={() => navigate(area === 'Examination schedule' ? '/admin/schedule' : area === 'Live monitoring' ? '/admin/monitoring' : area === 'Reports' ? '/admin/reports' : '/admin/users')}>Open</button></td></tr>)}
        </tbody></table></div></article>
        <article className="panel quick-panel"><div className="panel-heading"><div><h3>Quick Actions</h3></div></div><div className="quick-actions">
          <button onClick={() => navigate('/admin/users')}><span><Users /></span><div><strong>Add User</strong><small>User management</small></div></button>
          <button onClick={() => navigate('/admin/examinations')}><span><ClipboardCheck /></span><div><strong>Review Exams</strong><small>Examination setup</small></div></button>
          <button onClick={() => navigate('/admin/reports')}><span><FileText /></span><div><strong>Reports</strong><small>Institution reports</small></div></button>
          <button onClick={() => navigate('/admin/settings')}><span><Settings /></span><div><strong>Settings</strong><small>Portal settings</small></div></button>
        </div></article>
      </section>
    </RoleLayout>
  )
}

export function AdminWorkspace({ section }: { section: string }) {
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const schedules = useSchedules()
  const title = navigation.find((item) => item.path === `/admin/${section}`)?.label || 'Admin Workspace'
  const names: Record<string, string[]> = {
    users: ['Ananya Sharma — Student', 'Dr. Anita Patel — Faculty', 'Rahul Patil — Student'],
    faculty: ['Dr. Anita Patel', 'Dr. S. Deshmukh', 'Prof. M. Joshi'],
    students: ['Ananya Sharma', 'Rahul Patil', 'Neha Kulkarni'],
    subjects: ['Data Structures', 'Database Management', 'Operating Systems'],
    examinations: ['Data Structures — Mid Semester', 'Database Management', 'Computer Networks'],
    schedule: ['Data Structures — 18 Dec 2026', 'Database Management — 20 Dec 2026'],
    monitoring: ['Data Structures — 86 connected', 'Database Management — 72 connected'],
    reports: ['Examination Performance', 'Student Attendance', 'Faculty Activity'],
    notifications: ['New faculty account approved', 'Schedule updated', 'Report ready'],
    settings: ['Authentication', 'Examination security', 'Academic year'],
  }
  const items = (names[section] || ['Overview']).filter((item) => item.toLowerCase().includes(search.toLowerCase()))
  if (section === 'schedule') {
    const editing = schedules.find((schedule) => schedule.id === editingId)
    return (
      <RoleLayout title={title} role="Admin" name="Rajesh Kumar" initials="RK" navigation={navigation}>
        <section className="page-heading"><div><p className="demo-label">Shared demo schedule</p><h2>{title}</h2><p>Add and edit schedules shared with faculty and student views.</p></div><button className="outline-button" onClick={() => setShowAdd(!showAdd)}>{showAdd ? 'Cancel' : 'Add schedule'}</button></section>
        {showAdd && <ScheduleForm buttonLabel="Add schedule" onSubmit={(schedule) => { setSchedules([...schedules, { ...schedule, id: String(Date.now()) }]); setShowAdd(false); setMessage('Schedule added.') }} />}
        {editing && <ScheduleForm schedule={editing} buttonLabel="Save changes" onSubmit={(schedule) => { setSchedules(schedules.map((row) => row.id === editing.id ? { ...schedule, id: editing.id } : row)); setEditingId(''); setMessage('Schedule updated.') }} />}
        <section className="panel role-workspace">
          <div className="table-wrap schedule-table-wrap"><table className="schedule-table"><thead><tr><th>Examination</th><th>Subject</th><th>Date</th><th>Time</th><th>Actions</th></tr></thead><tbody>
            {schedules.map((schedule) => <tr key={schedule.id}><td><strong>{schedule.name}</strong></td><td>{schedule.subject}</td><td>{schedule.date}</td><td>{schedule.time}</td><td><div className="table-actions"><button className="text-button" onClick={() => setEditingId(schedule.id)}>Edit</button></div></td></tr>)}
          </tbody></table></div>
          {message && <p className="import-message">{message}</p>}
        </section>
      </RoleLayout>
    )
  }
  return (
    <RoleLayout title={title} role="Admin" name="Rajesh Kumar" initials="RK" navigation={navigation}>
      <section className="page-heading"><div><p className="demo-label">Demo section — backend not connected</p><h2>{title}</h2><p>Manage and review {title.toLowerCase()} records.</p></div><button className="outline-button" onClick={() => setMessage(`${title} action opened.`)}>New / Add</button></section>
      <section className="panel role-workspace">
        <div className="role-toolbar"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${title.toLowerCase()}...`} /><button className="outline-button" onClick={() => setMessage('Filters applied.')}>Filter</button></div>
        {items.map((item) => <div className="role-list-row" key={item}><strong>{item}</strong><div><button className="text-button" onClick={() => setMessage(`${item}: details opened.`)}>View</button>{section !== 'notifications' && <button className="text-button" onClick={() => setMessage(`${item}: edit opened.`)}>Edit</button>}</div></div>)}
        {!items.length && <p className="empty-message">No matching records.</p>}
        {message && <p className="import-message">{message}</p>}
      </section>
    </RoleLayout>
  )
}

function ScheduleForm({ schedule, buttonLabel, onSubmit }: { schedule?: ScheduleItem; buttonLabel: string; onSubmit: (schedule: Omit<ScheduleItem, 'id'>) => void }) {
  return (
    <form className="action-form schedule-add-form" onSubmit={(event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      onSubmit({ name: String(form.get('name') || ''), subject: String(form.get('subject') || ''), date: String(form.get('date') || ''), time: String(form.get('time') || '') })
    }}>
      <label>Examination name<input name="name" defaultValue={schedule?.name} required /></label>
      <label>Subject<input name="subject" defaultValue={schedule?.subject} required /></label>
      <label>Date<input name="date" defaultValue={schedule?.date} required /></label>
      <label>Time<input name="time" defaultValue={schedule?.time} required /></label>
      <button className="primary-button" type="submit">{buttonLabel}</button>
    </form>
  )
}
