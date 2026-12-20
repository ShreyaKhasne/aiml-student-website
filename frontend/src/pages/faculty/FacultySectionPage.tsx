import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FacultyLayout from '../../components/layout/FacultyLayout'
import { ScheduleItem, setSchedules, useSchedules } from '../../services/scheduleStore'

const sectionCopy: Record<string, { description: string; items: string[] }> = {
  subjects: { description: 'Review subjects assigned to your faculty account.', items: ['Data Structures', 'Database Management', 'Operating Systems'] },
  createExamination: { description: 'Configure examination details and question sets.', items: ['Examination details', 'Question selection', 'Schedule and instructions'] },
  examinations: { description: 'View and manage examinations created or assigned to you.', items: ['Draft examinations', 'Scheduled examinations', 'Completed examinations'] },
  schedule: { description: 'Review examination dates and timings.', items: ['Upcoming schedule', 'Rescheduling requests', 'Calendar view'] },
  assignments: { description: 'Manage student assignments and submissions.', items: ['Assigned students', 'Submission status', 'Assignment instructions'] },
  liveMonitoring: { description: 'Open live proctoring for authorized examinations.', items: ['Active sessions', 'Proctor alerts', 'Session controls'] },
  evaluation: { description: 'Evaluate submitted answer sheets.', items: ['Pending submissions', 'In-progress evaluation', 'Completed evaluation'] },
  results: { description: 'Review examination performance and student results.', items: ['Student marks', 'Pass percentage', 'Subject performance'] },
}

export default function FacultySectionPage({ section }: { section: string }) {
  const navigate = useNavigate()
  const [activeItem, setActiveItem] = useState<string | null>(null)
  const copy = sectionCopy[section]
  const title = section === 'createExamination' ? 'Create Examination' : section === 'liveMonitoring' ? 'Live Monitoring' : section.charAt(0).toUpperCase() + section.slice(1).replace(/([A-Z])/g, ' $1')

  return (
    <FacultyLayout title={title}>
      <section className="page-heading"><div><p className="demo-label">Demo section — backend not connected</p><h2>{title}</h2><p>{copy.description}</p></div><button className="outline-button" onClick={() => navigate('/faculty/dashboard')}>Back to Dashboard</button></section>
      {activeItem ? (
        <section className="panel section-detail">
          <div className="panel-heading">
            <div><h3>{activeItem}</h3><p>Dedicated workspace</p></div>
            <button className="outline-button" onClick={() => setActiveItem(null)}>Back to sections</button>
          </div>
          <div className="section-detail-body">
            {section === 'examinations' && <ExaminationSubsection name={activeItem} />}
            {section === 'schedule' && <ScheduleSubsection name={activeItem} />}
            {section === 'liveMonitoring' && <LiveMonitoringSubsection name={activeItem} />}
            {section === 'evaluation' && <EvaluationSubsection name={activeItem} />}
            {!['examinations', 'schedule', 'liveMonitoring', 'evaluation'].includes(section) && (
              <p>This dedicated <strong>{activeItem.toLowerCase()}</strong> workspace is ready. Records and actions can be connected to the backend here.</p>
            )}
          </div>
        </section>
      ) : (
      <section className="section-card-grid">
        {copy.items.map((item) => <article className="panel section-card" key={item}><h3>{item}</h3><p>Dedicated {item.toLowerCase()} workspace.</p><button className="text-button" onClick={() => setActiveItem(item)}>Open section</button></article>)}
      </section>
      )}
    </FacultyLayout>
  )
}

function ExaminationSubsection({ name }: { name: string }) {
  const isDraft = name === 'Draft examinations'
  const isScheduled = name === 'Scheduled examinations'
  const rows = isDraft
    ? [{ name: 'Database Management — Internal I', subject: 'CS-302', date: 'Not scheduled' }]
    : isScheduled
      ? [{ name: 'Data Structures — Mid Semester', subject: 'CS-201', date: '18 Dec 2026, 10:00 AM' }]
      : [{ name: 'Computer Networks — End Semester', subject: 'CS-305', date: '10 Dec 2026' }]

  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Examination</th><th>Subject</th><th>{isDraft ? 'Status' : 'Date & time'}</th><th>Action</th></tr></thead>
        <tbody>{rows.map((row) => (
          <tr key={row.name}>
            <td><strong>{row.name}</strong></td><td>{row.subject}</td><td>{isDraft ? 'Draft' : row.date}</td>
            <td><button className="text-button">{isDraft ? 'Continue editing' : isScheduled ? 'View schedule' : 'View results'}</button></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

function ScheduleSubsection({ name }: { name: string }) {
  const [message, setMessage] = useState('')
  const schedules = useSchedules()
  const [selectedSchedule, setSelectedSchedule] = useState<ScheduleItem | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState(false)
  const scheduleRowsState = schedules
  const replaceSchedules = (rows: ScheduleItem[]) => setSchedules(rows)
  if (name === 'Calendar view') {
    return <div className="schedule-calendar"><div className="calendar-month">December 2026</div><div className="calendar-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((day) => <b key={day}>{day}</b>)}{Array.from({ length: 31 }, (_, i) => <span className={i + 1 === 18 || i + 1 === 22 ? 'exam-day' : ''} key={i}>{i + 1}</span>)}</div></div>
  }
  if (selectedSchedule) {
    if (editingSchedule) {
      return (
        <form className="action-form schedule-add-form" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const updated = {
            id: selectedSchedule.id,
            name: String(form.get('name') || ''),
            subject: String(form.get('subject') || ''),
            date: String(form.get('date') || ''),
            time: String(form.get('time') || ''),
          }
          replaceSchedules(schedules.map((row) => row.id === selectedSchedule.id ? { ...updated, id: row.id } : row))
          setSelectedSchedule(updated)
          setEditingSchedule(false)
          setMessage('Schedule updated.')
        }}>
          <button type="button" className="text-button" onClick={() => setEditingSchedule(false)}>← Cancel editing</button>
          <label>Examination name<input name="name" defaultValue={selectedSchedule.name} required /></label>
          <label>Subject<input name="subject" defaultValue={selectedSchedule.subject} required /></label>
          <label>Date<input name="date" defaultValue={selectedSchedule.date} required /></label>
          <label>Time<input name="time" defaultValue={selectedSchedule.time} required /></label>
          <button className="primary-button" type="submit">Save changes</button>
        </form>
      )
    }
    return (
      <div className="schedule-detail">
        <button className="text-button" onClick={() => setSelectedSchedule(null)}>← Back to schedule</button>
        <h3>{selectedSchedule.name}</h3>
        <div className="schedule-detail-grid">
          <div><span>Subject</span><strong>{selectedSchedule.subject}</strong></div>
          <div><span>Date</span><strong>{selectedSchedule.date}</strong></div>
          <div><span>Time</span><strong>{selectedSchedule.time}</strong></div>
          <div><span>Duration</span><strong>2 hours</strong></div>
        </div>
        <p>Examination room and student assignment details can be added once the schedule is confirmed.</p>
        <button className="outline-button" onClick={() => setEditingSchedule(true)}>Edit schedule</button>
        {message && <p className="import-message">{message}</p>}
      </div>
    )
  }
  return (
    <div>
      {name === 'Rescheduling requests' ? (
        <div className="action-form">
          <p>Request a reschedule for the selected examination.</p>
          <label>Examination<select><option>Data Structures — Mid Semester</option><option>Database Management — Internal I</option></select></label>
          <label>New date<input type="date" /></label>
          <label>Reason<textarea placeholder="Enter reason for rescheduling" /></label>
          <button className="primary-button" onClick={() => setMessage('Reschedule request saved.')}>Submit request</button>
        </div>
      ) : (
        <>
          <div className="schedule-toolbar">
            <button className="outline-button" onClick={() => setShowAddForm(!showAddForm)}>{showAddForm ? 'Cancel' : 'Add schedule'}</button>
          </div>
          {showAddForm && (
            <form className="action-form schedule-add-form" onSubmit={(event) => {
              event.preventDefault()
              const form = new FormData(event.currentTarget)
              const nameValue = String(form.get('name') || '')
              const subjectValue = String(form.get('subject') || '')
              const dateValue = String(form.get('date') || '')
              const timeValue = String(form.get('time') || '')
              if (!nameValue || !subjectValue || !dateValue || !timeValue) return
              replaceSchedules([...schedules, { id: `${Date.now()}`, name: nameValue, subject: subjectValue, date: dateValue, time: timeValue }])
              setMessage('Schedule added.')
              setShowAddForm(false)
            }}>
              <label>Examination name<input name="name" required /></label>
              <label>Subject<input name="subject" required /></label>
              <label>Date<input name="date" type="date" required /></label>
              <label>Time<input name="time" type="time" required /></label>
              <button className="primary-button" type="submit">Add to schedule</button>
            </form>
          )}
          <div className="table-wrap schedule-table-wrap">
            <table className="schedule-table"><thead><tr><th>Examination</th><th>Subject</th><th>Date</th><th>Time</th><th className="schedule-actions-heading">Actions</th></tr></thead><tbody>
              {scheduleRowsState.map((row) => (
                <tr key={row.id}><td><strong>{row.name}</strong></td><td>{row.subject}</td><td>{row.date}</td><td>{row.time}</td><td className="schedule-actions-cell"><div className="table-actions"><button className="text-button" onClick={() => setSelectedSchedule(row)}>Open</button><button className="text-button" onClick={() => { setSelectedSchedule(row); setEditingSchedule(true) }}>Edit</button></div></td></tr>
              ))}
            </tbody></table>
          </div>
        </>
      )}
      {message && <p className="import-message">{message}</p>}
    </div>
  )
}

function LiveMonitoringSubsection({ name }: { name: string }) {
  const [message, setMessage] = useState('')
  if (name === 'Proctor alerts') {
    return <div className="monitor-list">
      {['Multiple faces detected — Student 214', 'No face detected for 45 seconds — Student 087'].map((alert) => (
        <div className="monitor-row" key={alert}><div><strong>{alert}</strong><small>2 minutes ago · Data Structures</small></div><button className="outline-button" onClick={() => setMessage(`Acknowledged: ${alert}`)}>Acknowledge</button></div>
      ))}
      {message && <p className="import-message">{message}</p>}
    </div>
  }
  if (name === 'Session controls') {
    return <div className="action-form"><p>Controls for the active Data Structures session.</p><div className="button-row"><button className="outline-button" onClick={() => setMessage('Session pause requested.')}>Pause session</button><button className="outline-button" onClick={() => setMessage('Student message sent.')}>Send announcement</button><button className="danger-button" onClick={() => setMessage('Session ended for selected students.')}>End session</button></div>{message && <p className="import-message">{message}</p>}</div>
  }
  return <div className="table-wrap"><table><thead><tr><th>Examination</th><th>Students</th><th>Status</th><th>Action</th></tr></thead><tbody><tr><td><strong>Data Structures — Mid Semester</strong></td><td>86 connected</td><td><span className="status ongoing">Live</span></td><td><button className="text-button" onClick={() => setMessage('Live monitoring workspace opened.')}>Open monitoring</button></td></tr></tbody></table>{message && <p className="import-message">{message}</p>}</div>
}

function EvaluationSubsection({ name }: { name: string }) {
  const [openSubmission, setOpenSubmission] = useState('')
  const pending = name !== 'Completed evaluation'
  return openSubmission ? (
    <div className="submission-detail">
      <button className="text-button" onClick={() => setOpenSubmission('')}>← Back to submissions</button>
      <h3>{openSubmission}</h3>
      <p>Answer sheet preview and scoring workspace.</p>
      <label>Marks awarded<input type="number" min="0" max="100" defaultValue={pending ? '' : '78'} /></label>
      <label>Faculty remarks<textarea defaultValue={pending ? '' : 'Good conceptual understanding.'} /></label>
      <button className="primary-button" onClick={() => setOpenSubmission('')}>{pending ? 'Save evaluation' : 'Close submission'}</button>
    </div>
  ) : (
    <div className="table-wrap"><table><thead><tr><th>Student</th><th>Examination</th><th>Status</th><th>Action</th></tr></thead><tbody>
      {(name === 'Pending submissions' ? [
        ['Ananya Sharma', 'Data Structures'],
        ['Rahul Patil', 'Database Management'],
      ] : name === 'In-progress evaluation' ? [['Neha Kulkarni', 'Operating Systems']] : [['Vikas Jadhav', 'Computer Networks']]).map(([student, exam]) => (
        <tr key={student}><td><strong>{student}</strong></td><td>{exam}</td><td><span className={`status ${name === 'Completed evaluation' ? 'completed' : name === 'In-progress evaluation' ? 'ongoing' : 'draft'}`}>{name}</span></td><td><button className="text-button" onClick={() => setOpenSubmission(`${student} — ${exam}`)}>{name === 'Completed evaluation' ? 'View evaluation' : 'Evaluate'}</button></td></tr>
      ))}
    </tbody></table></div>
  )
}
