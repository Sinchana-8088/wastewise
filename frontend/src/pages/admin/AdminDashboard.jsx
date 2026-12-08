
import { useEffect, useState } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/useLanguage'
import { translations } from '../../i18n/translations'
import '../../styles/admin/AdminDashboard.css'

function AdminDashboard() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const { language } = useLanguage()
  const t = translations[language] || translations.en

  useEffect(() => {
    const fetchDashboardSummary = async () => {
      try {
        const response = await api.get('/dashboard/summary')
        setSummary(response.data)
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load dashboard data.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardSummary()
  }, [])

  const dashboardCards = [
    {
      title: t.totalCitizens,
      value: summary?.totalCitizens,
      icon: '♙',
      color: 'green',
    },
    {
      title: t.activeDrivers,
      value: summary?.activeDrivers,
      icon: '♧',
      color: 'mint',
    },
    {
      title: t.totalVehicles,
      value: summary?.totalVehicles,
      icon: '▣',
      color: 'lime',
    },
    {
      title: t.activeRoutes,
      value: summary?.activeRoutes,
      icon: '⌖',
      color: 'blue',
    },
    {
      title: t.totalComplaints,
      value: summary?.totalComplaints,
      icon: '▤',
      color: 'orange',
    },
  ]

  return (
    <div className="ww-admin-dashboard">

      <div className="ww-dashboard-heading">
        <div>
          <span className="ww-dashboard-eyebrow">
            {t.adminOverview}
          </span>

          <h1>{t.adminDashboard}</h1>

          <p>{t.dashboardDescription}</p>
        </div>

        <div className="ww-dashboard-status">
          <span className="ww-status-dot"></span>
          {t.systemOverview}
        </div>
      </div>

      {loading && (
        <div className="ww-dashboard-message">
          <div className="spinner-border text-success"></div>
          <p>{t.loadingDashboard}</p>
        </div>
      )}

      {error && (
        <div className="ww-dashboard-error">
          <strong>{t.errorTitle}</strong>
          <p>{error === 'Unable to load dashboard data.'
            ? t.dashboardError
            : error}</p>
        </div>
      )}

      {!loading && !error && summary && (
        <>
          <div className="ww-dashboard-section-heading">
            <h2>{t.operationsSummary}</h2>
            <p>{t.operationsDescription}</p>
          </div>

          <div className="ww-dashboard-grid">
            {dashboardCards.map((card) => (
              <div
                className="ww-stat-card"
                key={card.title}
              >
                <div className="ww-stat-top">
                  <span className="ww-stat-title">
                    {card.title}
                  </span>

                  <span className={`ww-stat-icon ${card.color}`}>
                    {card.icon}
                  </span>
                </div>

                <div className="ww-stat-value">
                  {card.value ?? 0}
                </div>

                <div className="ww-stat-footer">
                  <span className="ww-stat-indicator"></span>
                  {t.currentOverview}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {!loading && !error && !summary && (
        <div className="ww-dashboard-message">
          <p>{t.noDashboardData}</p>
        </div>
      )}

    </div>
  )
}

export default AdminDashboard
