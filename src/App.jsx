import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './supabase'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import KeysPage from './pages/KeysPage'
import PropertiesPage from './pages/PropertiesPage'
import LoanPage from './pages/LoanPage'
import ReturnPage from './pages/ReturnPage'
import LogPage from './pages/LogPage'

function ProtectedRoute({ session, children }) {
  if (!session) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => listener.subscription.unsubscribe()
  }, [])

  if (session === undefined) return null

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route path="/*" element={
          <ProtectedRoute session={session}>
            <Layout session={session}>
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/nokler" element={<KeysPage />} />
                <Route path="/eiendommer" element={<PropertiesPage />} />
                <Route path="/utlan" element={<LoanPage />} />
                <Route path="/innlevering" element={<ReturnPage />} />
                <Route path="/logg" element={<LogPage />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        } />
      </Routes>
    </BrowserRouter>
  )
}
