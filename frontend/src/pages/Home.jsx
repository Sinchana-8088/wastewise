
import { Link } from 'react-router-dom'

import { useAuth } from '../context/useAuth'

import { translations } from '../i18n/translations'

import './../styles/home/Home.css'

function Home() {
  const { user } = useAuth()

  // Always use English translations.
  const t = translations.en

  // Redirect an already logged-in user to their dashboard.
  const adminLoginPath =
    user?.role === 'ADMIN' ? '/admin/dashboard' : '/login/admin'

  const driverLoginPath =
    user?.role === 'DRIVER' ? '/driver/dashboard' : '/login/driver'

  const citizenLoginPath =
    user?.role === 'CITIZEN' ? '/citizen/dashboard' : '/login/citizen'

  return (
    <div className="ww-home">

      {/* Top Navigation */}
      <nav className="ww-navbar">

        <Link to="/" className="ww-brand">
          <span className="ww-brand-icon">♻</span>
          WasteWise
        </Link>

        <div className="ww-nav-links">

          <a href="#features">{t.features}</a>

          <a href="#about">{t.about}</a>

          <Link to={adminLoginPath}>
            {t.adminLogin}
          </Link>

          <Link to={citizenLoginPath} className="ww-nav-login">
            {t.getStarted}
          </Link>

        </div>
      </nav>

      {/* Secondary Navigation */}
      <div className="ww-subnav">

        <a href="#features">{t.smartCollection}</a>

        <a href="#features">{t.vehicleTracking}</a>

        <a href="#features">{t.citizenServices}</a>

        <a href="#about">{t.cleanerCommunities}</a>

      </div>

      {/* Hero Section */}
      <section className="ww-hero" id="about">

        <div className="ww-hero-overlay"></div>

        <div className="ww-hero-content">

          <div className="ww-eyebrow">
            <span></span>
            {t.eyebrow}
          </div>

          <h1>
            {t.heroLine1}
            <br />
            {t.heroLine2} <span>{t.heroHighlight}</span>
          </h1>

          <p className="ww-description">
            {t.description}
          </p>

          <div className="ww-hero-buttons">

            <Link to={citizenLoginPath} className="ww-primary-btn">
              {t.citizenPortal} <span>→</span>
            </Link>

            <a href="#features" className="ww-secondary-btn">
              {t.explore}
            </a>

          </div>

          <div className="ww-hero-note">
            <span className="ww-live-dot"></span>
            {t.heroNote}
          </div>

        </div>

        <div className="ww-hero-bottom">
          <span>{t.project}</span>
          <span>{t.future}</span>
        </div>

      </section>

      {/* Features / Role Selection */}
      <section className="ww-features" id="features">

        <div className="ww-section-heading">
          <span>{t.sectionEyebrow}</span>
          <h2>{t.choosePortal}</h2>
          <p>{t.portalDescription}</p>
        </div>

        <div className="ww-role-grid">

          {/* Admin Card */}
          <div className="ww-role-card">

            <div className="ww-role-icon">⌘</div>

            <h3>{t.administrator}</h3>

            <p>{t.adminDescription}</p>

            <Link to={adminLoginPath}>
              {t.adminLogin} <span>→</span>
            </Link>

          </div>

          {/* Driver Card */}
          <div className="ww-role-card">

            <div className="ww-role-icon">♧</div>

            <h3>{t.driver}</h3>

            <p>{t.driverDescription}</p>

            <Link to={driverLoginPath}>
              {t.driverLogin} <span>→</span>
            </Link>

          </div>

          {/* Citizen Card */}
          <div className="ww-role-card">

            <div className="ww-role-icon">◎</div>

            <h3>{t.citizen}</h3>

            <p>{t.citizenDescription}</p>

            <Link to={citizenLoginPath}>
              {t.citizenLogin} <span>→</span>
            </Link>

          </div>

        </div>

      </section>

      {/* Footer */}
      <footer className="ww-footer">

        <Link to="/" className="ww-brand">
          <span className="ww-brand-icon">♻</span>
          WasteWise
        </Link>

        <p>{t.footerDescription}</p>

        <span>{t.copyright}</span>

      </footer>

    </div>
  )
}

export default Home
