import './App.css'
import { Routes, Route } from 'react-router-dom'
import LoginPage from './pages/auth/LoginPage/LoginPage'
import AdminLayout from './pages/admin/AdminLayout/AdminLayout'
import ProtectedRoute from './components/ProtectedRoute'
import AdminDashboardPage from './pages/admin/AdminDashboardPage/AdminDashboardPage'
import AdminCoursesPage from './pages/admin/AdminCoursesPage/AdminCoursesPage'
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage/AdminAuditLogsPage'
import AdminExamsPage from './pages/admin/AdminExamsPage/AdminExamsPage'
import AdminExamQuestionsPage from './pages/admin/AdminExamQuestionsPage/AdminExamQuestionsPage'
import AdminCandidatesPage from './pages/admin/AdminCandidatesPage/AdminCandidatesPage'
import AdminProctorsPage from './pages/admin/AdminProctorsPage/AdminProctorsPage'
import AdminRoomsPage from './pages/admin/AdminRoomsPage/AdminRoomsPage'
import AdminExamResultsPage from './pages/admin/AdminExamResultsPage/AdminExamResultsPage'
import AdminCustomizePage from './pages/admin/AdminCustomizePage/AdminCustomizePage'
import SuperUserLayout from './pages/superuser/SuperUserLayout/SuperUserLayout'
import SuperUserDashboardPage from './pages/superuser/SuperUserDashboardPage/SuperUserDashboardPage'
import SuperUserUsersPage from './pages/superuser/SuperUserUsersPage/SuperUserUsersPage'
import SuperUserCoursesPage from './pages/superuser/SuperUserCoursesPage/SuperUserCoursesPage'
import SuperUserAuditLogsPage from './pages/superuser/SuperUserAuditLogsPage/SuperUserAuditLogsPage'
import SuperUserCustomizePage from './pages/superuser/SuperUserCustomizePage/SuperUserCustomizePage'
import { BrandingProvider } from './context/BrandingContext'
import ProctorLayout from './pages/proctor/ProctorLayout/ProctorLayout'
import ProctorDashboard from './pages/proctor/ProctorDashboard/ProctorDashboard'
import ProctorControlCenter from './pages/proctor/ProctorControlCenter/ProctorControlCenter'
import ProctorSessionHistory from './pages/proctor/ProctorSessionHistory/ProctorSessionHistory'
import CandidateEntry from './pages/candidate/CandidateEntry/CandidateEntry'
import PreExamProcedure from './pages/candidate/PreExamProcedure/PreExamProcedure'
import ExamEnvironment from './pages/candidate/ExamEnvironment/ExamEnvironment'


function App() {

  return (
    <BrandingProvider>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="ADMIN">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route path="" element={<AdminDashboardPage />} />
          <Route path="courses" element={<AdminCoursesPage />} />
          <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          <Route path="candidates" element={<AdminCandidatesPage />} />
          <Route path="proctors" element={<AdminProctorsPage />} />
          <Route path="exams" element={<AdminExamsPage />} />
          <Route path="rooms" element={<AdminRoomsPage />} />

          <Route path="exams/:id/questions" element={<AdminExamQuestionsPage />} />
          <Route path="exams/:examId/results" element={<AdminExamResultsPage />} />
          <Route path="customize" element={<AdminCustomizePage />} />
        </Route>

        <Route
          path="/proctor"
          element={
            <ProtectedRoute allowedRole="PROCTOR">
              <ProctorLayout />
            </ProtectedRoute>
          }
        >
          <Route path="" element={<ProctorDashboard />} />
          <Route path="room/:id" element={<ProctorControlCenter />} />
          <Route path="session-history" element={<ProctorSessionHistory />} />
        </Route>

        <Route
          path="/superuser"
          element={
            <ProtectedRoute allowedRole="SUPERUSER">
              <SuperUserLayout />
            </ProtectedRoute>
          }
        >
          <Route path="" element={<SuperUserDashboardPage />} />
          <Route path="users" element={<SuperUserUsersPage />} />
          <Route path="courses" element={<SuperUserCoursesPage />} />
          <Route path="audit-logs" element={<SuperUserAuditLogsPage />} />
          <Route path="customize" element={<SuperUserCustomizePage />} />
        </Route>

        <Route
          path="/candidate"
          element={
            <ProtectedRoute allowedRole="CANDIDATE">
              {/* Streamlined flow: direct to Entry page */}
              <div className="min-h-screen bg-slate-50">
                <CandidateEntry />
              </div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/candidate/procedure/:registrationId"
          element={
            <ProtectedRoute allowedRole="CANDIDATE">
              <PreExamProcedure />
            </ProtectedRoute>
          }
        />
        <Route
          path="/candidate/environment/:registrationId"
          element={
            <ProtectedRoute allowedRole="CANDIDATE">
              <ExamEnvironment />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrandingProvider>
  )
}

export default App
