import { BarChart3, Download, FileText, Users } from 'lucide-react'
import FacultyLayout from '../../components/layout/FacultyLayout'

export default function ReportsPage() {
  return (
    <FacultyLayout title="Reports">
      <section className="page-heading"><div><p className="demo-label">Demo data — backend not connected</p><h2>Reports</h2><p>Generate and export faculty examination reports.</p></div><button className="outline-button"><Download size={16} /> Export report</button></section>
      <section className="report-summary">
        <article className="panel"><BarChart3 /><div><span>Exams reported</span><strong>24</strong></div></article>
        <article className="panel"><Users /><div><span>Students evaluated</span><strong>486</strong></div></article>
        <article className="panel"><FileText /><div><span>Reports available</span><strong>12</strong></div></article>
      </section>
      <section className="panel report-table">
        <div className="panel-heading"><div><h3>Available reports</h3><p>Faculty reporting workspace</p></div></div>
        <div className="table-wrap"><table><thead><tr><th>Report</th><th>Period</th><th>Status</th><th>Action</th></tr></thead><tbody>
          <tr><td>Examination Performance</td><td>December 2026</td><td><span className="status completed">Ready</span></td><td><button className="text-button">Download</button></td></tr>
          <tr><td>Student Attendance</td><td>Semester I</td><td><span className="status completed">Ready</span></td><td><button className="text-button">Download</button></td></tr>
        </tbody></table></div>
      </section>
    </FacultyLayout>
  )
}
