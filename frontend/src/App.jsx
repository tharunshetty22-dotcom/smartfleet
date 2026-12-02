import { useState } from 'react'
import VehicleList from './components/VehicleList.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import './layout.css'

const PAGES = [
  { id: 'dashboard', label: 'Dashboard', Component: DashboardPage },
  { id: 'vehicles', label: 'Vehicles', Component: VehicleList },
]

export default function App() {
  const [pageId, setPageId] = useState('dashboard')
  const { Component } = PAGES.find((page) => page.id === pageId)

  return (
    <main>
      <h1>SmartFleet</h1>
      <nav aria-label="Main">
        {PAGES.map((page) => (
          <button
            key={page.id}
            type="button"
            aria-current={page.id === pageId ? 'page' : undefined}
            onClick={() => setPageId(page.id)}
          >
            {page.label}
          </button>
        ))}
      </nav>
      <Component />
    </main>
  )
}