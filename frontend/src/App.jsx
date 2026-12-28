import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppProvider from './context/AppProvider.jsx'
import SiteLayout from './common/SiteLayout.jsx'
import AdminLayout from './common/AdminLayout.jsx'
import ScrollToTop from './common/ScrollToTop.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import DiagnosePage from './pages/DiagnosePage.jsx'
import ResultPage from './pages/ResultPage.jsx'
import GuidancePage from './pages/GuidancePage.jsx'
import ChatPage from './pages/ChatPage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import DiagnosisDetailPage from './pages/DiagnosisDetailPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import AdminLoginPage from './pages/AdminLoginPage.jsx'
import AdminDashboardPage from './pages/AdminDashboardPage.jsx'
import AdminUsersPage from './pages/AdminUsersPage.jsx'
import AdminKnowledgeBasePage from './pages/AdminKnowledgeBasePage.jsx'
import AdminSettingsPage from './pages/AdminSettingsPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

export default function App() {
  return <AppProvider>
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="diagnose" element={<DiagnosePage />} />
          <Route path="result" element={<ResultPage />} />
          <Route path="guidance" element={<GuidancePage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="history/:id" element={<DiagnosisDetailPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="admin/login" element={<AdminLoginPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="knowledge-base" element={<AdminKnowledgeBasePage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </AppProvider>
}
