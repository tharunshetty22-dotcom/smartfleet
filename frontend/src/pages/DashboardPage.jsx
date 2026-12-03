import { useEffect, useState } from 'react'
import { getDashboard } from '../services/dashboardApi.js'
import AssistantBox from '../components/AssistantBox.jsx'
import './DashboardPage.css'

const SEVERITY_LABELS = { overdue: 'Overdue', upcoming: 'Upcoming' }

function Stat({ label, value }) {
  return (
    <div className="stat" role="group" aria-label={label}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  )
}

// Overdue alerts first; the sort keeps the original order within each group
const overdueFirst = (alerts) =>
  [...alerts].sort(
    (a, b) => Number(b.severity === 'overdue') - Number(a.severity === 'overdue'),
  )

const alertKey = (alert) => `${alert.type}-${alert.vehicleId}-${alert.maintenanceId ?? ''}`

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    getDashboard()
      .then((result) => {
        if (!ignore) setData(result)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
    return () => {
      ignore = true
    }
  }, [])

  if (error) return <p role="alert">Could not load the dashboard: {error}</p>
  if (!data) return <p>Loading dashboard...</p>

  const { vehicles, alertCounts, alerts } = data

  return (
    <section>
      <h2>Fleet overview</h2>
      <div className="stats">
        <Stat label="Total vehicles" value={vehicles.total} />
        <Stat label="Active vehicles" value={vehicles.active} />
        <Stat label="Inactive vehicles" value={vehicles.inactive} />
        <Stat label="Vehicles in maintenance" value={vehicles.maintenance} />
        <Stat label="Overdue alerts" value={alertCounts.overdue} />
        <Stat label="Upcoming alerts" value={alertCounts.upcoming} />
      </div>

      <h2>Alerts</h2>
      {alerts.length === 0 ? (
        <p>No alerts. Everything is on schedule.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Severity</th>
              <th>Vehicle</th>
              <th>Alert</th>
            </tr>
          </thead>
          <tbody>
            {overdueFirst(alerts).map((alert) => (
              <tr key={alertKey(alert)}>
                <td className={`severity-${alert.severity}`}>
                  {SEVERITY_LABELS[alert.severity] ?? alert.severity}
                </td>
                <td>{alert.registrationNumber}</td>
                <td>{alert.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    <AssistantBox />
    </section>
  )
}
