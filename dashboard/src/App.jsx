import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [apiStatus, setApiStatus] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchApiStatus = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000'
        const response = await fetch(`${apiUrl}/health`)
        const data = await response.json()
        setApiStatus(data)
      } catch (error) {
        console.error('Error fetching API status:', error)
        setApiStatus({ status: 'error', message: error.message })
      } finally {
        setLoading(false)
      }
    }

    fetchApiStatus()
    const interval = setInterval(fetchApiStatus, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="App">
      <header className="App-header">
        <h1>BTC Trading Bot Dashboard</h1>
        <p>Milestone 0 - Project Setup Complete</p>
      </header>

      <main className="App-main">
        <div className="status-card">
          <h2>API Status</h2>
          {loading ? (
            <p>Loading...</p>
          ) : apiStatus ? (
            <div>
              <p className={`status ${apiStatus.status === 'healthy' ? 'success' : 'error'}`}>
                Status: {apiStatus.status}
              </p>
              <p>Database: {apiStatus.database || 'unknown'}</p>
              <p>Timestamp: {apiStatus.timestamp}</p>
            </div>
          ) : (
            <p className="status error">Unable to connect to API</p>
          )}
        </div>

        <div className="info-card">
          <h2>Next Steps</h2>
          <ul>
            <li>Milestone 1: Data & Storage Foundation</li>
            <li>Milestone 2: Strategy Engine & Backtester</li>
            <li>Milestone 3: FastAPI Dashboard API</li>
            <li>Milestone 4: React Dashboard Features</li>
          </ul>
        </div>
      </main>
    </div>
  )
}

export default App
