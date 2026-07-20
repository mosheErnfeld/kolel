import type { ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Provider as ReduxProvider } from 'react-redux'
import { QueryClientProvider } from '@tanstack/react-query'
import { store } from './redux/store'
import { queryClient } from './react-query/queryClient'
import { LoginPage } from './pages/LoginPage'
import { AttendancePage } from './pages/AttendancePage'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PublicRoute } from './components/PublicRoute'
import { AppLayout } from './components/layout/AppLayout'
import { useAppInit } from './hooks/useAppInit'
import { AvreichimPage } from './pages/AvreichimPage'
import { AvreichDetailPage } from './pages/AvreichDetailPage'
import { SedarimPage } from './pages/SedarimPage'
import { SederDetailPage } from './pages/SederDetailPage'
import { ManagementPage } from './pages/ManagementPage'
import { CalendarPage } from './pages/CalendarPage'

function AppInitializer({ children }: { children: ReactNode }) {
  useAppInit()
  return <>{children}</>
}

function App() {
  return (
    <ReduxProvider store={store}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppInitializer>
            <Routes>
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <LoginPage />
                  </PublicRoute>
                }
              />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AttendancePage />} />
                <Route path="/avreichim" element={<AvreichimPage />} />
                <Route path="/avreichim/:id" element={<AvreichDetailPage />} />
                <Route path="/sedarim" element={<SedarimPage />} />
                <Route path="/sedarim/:id" element={<SederDetailPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/management" element={<ManagementPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppInitializer>
        </BrowserRouter>
      </QueryClientProvider>
    </ReduxProvider>
  )
}

export default App
