import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@renderer/stores/authStore'
import { useCompanyStore } from '@renderer/stores/companyStore'
import Layout from './components/Layout'
import Login from './pages/Login'
import CompanySetup from './pages/CompanySetup'
import Dashboard from './pages/Dashboard'
import Parties from './pages/Parties'
import Items from './pages/Items'
import Units from './pages/Units'
import TaxGroups from './pages/TaxGroups'
import Sales from './pages/Sales'
import Purchases from './pages/Purchases'
import Stock from './pages/Stock'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import NotFound from './pages/NotFound'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore()
  const { currentCompany } = useCompanyStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!currentCompany && window.location.pathname !== '/company-setup') {
    return <Navigate to="/company-setup" replace />
  }

  return <>{children}</>
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="company-setup" element={<CompanySetup />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="parties" element={<Parties />} />
        <Route path="items" element={<Items />} />
        <Route path="units" element={<Units />} />
        <Route path="tax-groups" element={<TaxGroups />} />
        <Route path="sales" element={<Sales />} />
        <Route path="purchases" element={<Purchases />} />
        <Route path="stock" element={<Stock />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App