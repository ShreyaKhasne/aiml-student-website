import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import LoginPage from './pages/auth/LoginPage'
import FacultyDashboard from './pages/faculty/FacultyDashboard'
import RolePlaceholder from './pages/RolePlaceholder'
import QuestionBankPage from './pages/faculty/QuestionBankPage'
import FacultySectionPage from './pages/faculty/FacultySectionPage'
import ReportsPage from './pages/faculty/ReportsPage'
import { AdminDashboard, AdminWorkspace } from './pages/admin/AdminPages'
import { StudentDashboard, StudentExamPage, StudentWorkspace } from './pages/student/StudentPages'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
      <Route path="/faculty/question-bank" element={<QuestionBankPage />} />
      <Route path="/faculty/subjects" element={<FacultySectionPage section="subjects" />} />
      <Route path="/faculty/create-examination" element={<FacultySectionPage section="createExamination" />} />
      <Route path="/faculty/examinations" element={<FacultySectionPage section="examinations" />} />
      <Route path="/faculty/schedule" element={<FacultySectionPage section="schedule" />} />
      <Route path="/faculty/assignments" element={<FacultySectionPage section="assignments" />} />
      <Route path="/faculty/live-monitoring" element={<FacultySectionPage section="liveMonitoring" />} />
      <Route path="/faculty/evaluation" element={<FacultySectionPage section="evaluation" />} />
      <Route path="/faculty/results" element={<FacultySectionPage section="results" />} />
      <Route path="/faculty/reports" element={<ReportsPage />} />
      <Route path="/student/dashboard" element={<StudentDashboard />} />
      <Route path="/student/:section" element={<StudentSectionRoute />} />
      <Route path="/student/exam/:examId" element={<StudentExamPage />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/:section" element={<AdminSectionRoute />} />
      <Route path="/proctor/dashboard" element={<RolePlaceholder role="Proctor" />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

function AdminSectionRoute() {
  const { section = 'users' } = useParams()
  return <AdminWorkspace section={section} />
}

function StudentSectionRoute() {
  const { section = 'examinations' } = useParams()
  return <StudentWorkspace section={section} />
}
