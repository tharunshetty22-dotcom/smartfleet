import { useEffect, useState } from 'react'
import VehicleList from './components/VehicleList.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import DriversPage from './pages/DriversPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MaintenancePage from './pages/MaintenancePage.jsx'
import ManagersPage from './pages/ManagersPage.jsx'
import { getCurrentUser } from './services/session.js'
import { clearToken, getToken, setUnauthorizedHandler } from './services/apiClient.js'
import './layout.css'

const PAGES = [
  { id: 'dashboard', label: 'Dashboard', Component: DashboardPage },
  { id: 'vehicles', label: 'Vehicles', Component: VehicleList },
  { id: 'drivers', label: 'Drivers', Component: DriversPage },
  { id: 'maintenance', label: 'Maintenance', Component: MaintenancePage },
  { id: 'managers', label: 'Managers', Component: ManagersPage, adminOnly: true },
]

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(getToken()))
  const [pageId, setPageId] = useState('dashboard')

  // An expired or invalid token sends the user back to the login page
  useEffect(() => {
    setUnauthorizedHandler(() => setLoggedIn(false))
    return () => setUnauthorizedHandler(null)
  }, [])

  function handleLoggedIn() {
    setPageId('dashboard')
    setLoggedIn(true)
  }

  function handleLogout() {
    clearToken()
    setLoggedIn(false)
  }

  if (!loggedIn) return <LoginPage onLoggedIn={handleLoggedIn} />

  const isAdmin = getCurrentUser().role === 'admin'
  const pages = PAGES.filter((page) => isAdmin || !page.adminOnly)
  const { Component } = pages.find((page) => page.id === pageId) ?? pages[0]

  return (
    <main>
      <nav aria-label="Main">
        {pages.map((page) => (
          <button
            key={page.id}
            type="button"
            aria-current={page.id === pageId ? 'page' : undefined}
            onClick={() => setPageId(page.id)}
          >
            {page.label}
          </button>
        ))}
        <button type="button" onClick={handleLogout}>
          Log out
        </button>
      </nav>
      <Component />
    </main>
  )
}

