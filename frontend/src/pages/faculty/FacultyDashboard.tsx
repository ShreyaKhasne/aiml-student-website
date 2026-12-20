import FacultyLayout from '../../components/layout/FacultyLayout'
import { useNavigate } from 'react-router-dom'
import { BarChart as RechartsBarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, CalendarDays, ClipboardList, FileQuestion, Plus, TrendingUp, Upload, Eye, MoreHorizontal } from 'lucide-react'

const exams = [
  { name: 'Data Structures — Mid Sem', subject: 'CS-201', date: '18 Dec 2026', time: '10:00 AM', duration: '2 hrs', status: 'Scheduled' },
  { name: 'Database Management', subject: 'CS-302', date: '20 Dec 2026', time: '02:00 PM', duration: '3 hrs', status: 'Draft' },
  { name: 'Operating Systems', subject: 'CS-401', date: '22 Dec 2026', time: '09:30 AM', duration: '2 hrs', status: 'Ongoing' },
  { name: 'Computer Networks', subject: 'CS-305', date: '10 Dec 2026', time: '11:00 AM', duration: '2 hrs', status: 'Completed' },
]

const chartData = [
  { name: 'A', score: 82 }, { name: 'B', score: 74 }, { name: 'C', score: 88 },
  { name: 'D', score: 69 }, { name: 'E', score: 91 }, { name: 'F', score: 77 },
]

export default function FacultyDashboard() {
  const navigate = useNavigate()
  const stats = [
    { label: 'Total Examinations', value: '24', detail: '3 this month', icon: ClipboardList, trend: '+12%' },
    { label: 'Total Questions', value: '1,248', detail: 'Across 8 subjects', icon: FileQuestion, trend: '+8%' },
    { label: 'Upcoming Examinations', value: '06', detail: 'Next 30 days', icon: CalendarDays, trend: '' },
    { label: 'Average Performance', value: '78.4%', detail: 'Last 5 examinations', icon: TrendingUp, trend: '+4.2%' },
  ]

  return (
    <FacultyLayout title="Faculty Dashboard">
      <section className="welcome-row">
        <div>
          <p className="demo-label">Demo data — backend not connected</p>
          <h2>Welcome Back, Faculty!</h2>
          <p>Manage your examinations, question bank and student performance.</p>
        </div>
        <div className="faculty-context"><strong>Dr. Anita Patel</strong><span>Computer Science · 8 subjects</span></div>
      </section>

      <section className="stats-grid">
        {stats.map(({ label, value, detail, icon: Icon, trend }) => (
          <article className="stat-card" key={label}>
            <div className="stat-icon"><Icon /></div>
            <div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
            {trend && <em>{trend}</em>}
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="panel schedule-panel">
          <div className="panel-heading"><div><h3>Examination Schedule</h3><p>Manage upcoming and recent examinations</p></div><button className="text-button">View all</button></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Examination</th><th>Date & Time</th><th>Duration</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {exams.map((exam) => (
                  <tr key={exam.name}>
                    <td><strong>{exam.name}</strong><span>{exam.subject}</span></td>
                    <td>{exam.date}<span>{exam.time}</span></td>
                    <td>{exam.duration}</td>
                    <td><span className={`status ${exam.status.toLowerCase()}`}>{exam.status}</span></td>
                    <td><div className="row-actions"><button title="View"><Eye size={16} /></button><button title="More actions"><MoreHorizontal size={16} /></button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <article className="panel quick-panel">
          <div className="panel-heading"><div><h3>Quick Actions</h3><p>Common tasks</p></div></div>
          <div className="quick-actions">
            <button onClick={() => navigate('/faculty/create-examination')}><span><Plus /></span><div><strong>Create Examination</strong><small>Set up a new exam</small></div></button>
            <button onClick={() => navigate('/faculty/question-bank')}><span><FileQuestion /></span><div><strong>Add Questions</strong><small>Open question bank</small></div></button>
            <button onClick={() => navigate('/faculty/question-bank')}><span><Upload /></span><div><strong>Import Questions</strong><small>Upload CSV or Excel</small></div></button>
            <button onClick={() => navigate('/faculty/results')}><span><BarChart3 /></span><div><strong>View Results</strong><small>Analyze performance</small></div></button>
          </div>
        </article>
      </section>

      <section className="lower-grid">
        <article className="panel chart-panel">
          <div className="panel-heading"><div><h3>Student Performance</h3><p>Average score by subject section</p></div></div>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={chartData} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: '#f5f7fa' }} />
                <Bar dataKey="score" fill="#244b75" radius={[5, 5, 0, 0]} barSize={28} />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="panel activity-panel">
          <div className="panel-heading"><div><h3>Recent Activity</h3><p>Latest portal updates</p></div></div>
          <ul>
            <li><span className="activity-dot gold" /><div><strong>Results published</strong><small>Database Management · 2h ago</small></div></li>
            <li><span className="activity-dot blue" /><div><strong>42 submissions received</strong><small>Data Structures · 5h ago</small></div></li>
            <li><span className="activity-dot green" /><div><strong>25 questions added</strong><small>Operating Systems · Yesterday</small></div></li>
            <li><span className="activity-dot gray" /><div><strong>Exam rescheduled</strong><small>Computer Networks · Yesterday</small></div></li>
          </ul>
        </article>
      </section>
    </FacultyLayout>
  )
}
