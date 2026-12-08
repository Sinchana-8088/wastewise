
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useLanguage } from '../context/useLanguage'
import { translations } from '../i18n/translations'
import '../styles/admin/AdminLayout.css'

function AdminLayout() {
    const { user, logout } = useAuth()
    const { language } = useLanguage()
    const t = translations[language] || translations.en
    const navigate = useNavigate()

    const handleLogout = async () => {
        try {
            await logout()
        } catch (error) {
            console.error('Logout request failed:', error)
        } finally {
            navigate('/login')
        }
    }

    return (
        <div className="ww-admin-layout">
            <aside className="ww-admin-sidebar">
                <div className="ww-admin-brand">
                    <h2>WasteWise</h2>
                    <p>{t.municipalManagement}</p>
                </div>

                <div className="ww-sidebar-divider"></div>

                <p className="ww-sidebar-heading">
                    {t.mainMenu}
                </p>

                <nav className="ww-admin-navigation">
                    <NavLink
                        to="/"
                        end
                        className={({ isActive }) =>
                            `ww-admin-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-nav-icon">⌂</span>
                        Home
                    </NavLink>

                    <NavLink
                        to="/admin/dashboard"
                        className={({ isActive }) =>
                            `ww-admin-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-nav-icon">▦</span>
                        {t.dashboard}
                    </NavLink>

                    <NavLink
                        to="/admin/users"
                        className={({ isActive }) =>
                            `ww-admin-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-nav-icon">♙</span>
                        {t.userManagement}
                    </NavLink>

                    <NavLink
                        to="/admin/areas"
                        className={({ isActive }) =>
                            `ww-admin-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-nav-icon">⌖</span>
                        {t.areaManagement}
                    </NavLink>

                    <NavLink
                        to="/admin/wards"
                        className={({ isActive }) =>
                            `ww-admin-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-nav-icon">▤</span>
                        {t.wardManagement}
                    </NavLink>

                    <NavLink
                        to="/admin/drivers"
                        className={({ isActive }) =>
                            `ww-admin-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-nav-icon">♟</span>
                        {t.driverManagement}
                    </NavLink>

                    <NavLink
                        to="/admin/route-assignments"
                        className={({ isActive }) =>
                            `ww-admin-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-nav-icon">⇄</span>
                        {t.routeAssignment}
                    </NavLink>

                    <NavLink
                        to="/admin/vehicles"
                        className={({ isActive }) =>
                            `ww-admin-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-nav-icon">🚛</span>
                        {t.vehicleManagement}
                    </NavLink>
					<NavLink to="/admin/schedules"
					    className={({ isActive }) =>
					        `ww-admin-nav-link ${isActive ? 'active' : ''}`
					    }
					>
					    <span className="ww-nav-icon">📅</span>
					    {t.scheduleManagement}
					</NavLink>
                </nav>

                <div className="ww-admin-sidebar-footer">
                    <div className="ww-sidebar-divider"></div>

                    <div className="ww-admin-user">
                        <div className="ww-admin-avatar">
                            {(user?.fullName || t.admin).charAt(0).toUpperCase()}
                        </div>

                        <div className="ww-admin-user-info">
                            <p>{user?.fullName || t.admin}</p>
                            <span>{t.administratorRole}</span>
                        </div>
                    </div>

                    <button
                        className="ww-admin-logout"
                        onClick={handleLogout}
                    >
                        <span>↪</span>
                        {t.logout}
                    </button>
                </div>
            </aside>

            <main className="ww-admin-main">
                <header className="ww-admin-header">
                    <div>
                        <span className="ww-header-eyebrow">WASTEWISE</span>
                        <h3>{t.adminPanel}</h3>
                    </div>

                    <span className="ww-admin-role-badge">
                        <span className="ww-online-dot"></span>
                        ADMIN
                    </span>
                </header>

                <div className="ww-admin-content">
                    <Outlet />
                </div>
            </main>
        </div>
    )
}

export default AdminLayout
