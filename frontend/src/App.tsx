import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout/app-shell'
import { LandingPage } from '@/pages/landing-page'
import { LoginPage } from '@/pages/login-page'
import { SignupPage } from '@/pages/signup-page'
import { ForgotPasswordPage } from '@/pages/forgot-password-page'
import { DashboardPage } from '@/pages/dashboard-page'
import { MeetingsPage } from '@/pages/meetings-page'
import { MeetingDetailPage } from '@/pages/meeting-detail-page'
import { MeetingRoomPage } from '@/pages/meeting-room-page'
import { JoinPage } from '@/pages/join-page'
import { UploadPage } from '@/pages/upload-page'
import { AssistantPage } from '@/pages/assistant-page'
import { ActionItemsPage } from '@/pages/action-items-page'
import { SearchPage } from '@/pages/search-page'
import { SettingsPage } from '@/pages/settings-page'
import { NotFoundPage } from '@/pages/not-found-page'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0 })
  }, [pathname, hash])
  return null
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/meet/:roomCode" element={<MeetingRoomPage />} />
        <Route path="/app" element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="meetings" element={<MeetingsPage />} />
          <Route path="meetings/:meetingId" element={<MeetingDetailPage />} />
          <Route path="join" element={<JoinPage />} />
          <Route path="upload" element={<UploadPage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="action-items" element={<ActionItemsPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  )
}
