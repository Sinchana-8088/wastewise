
import { NavLink, Outlet, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/useAuth'

import '../styles/citizen/CitizenLayout.css'

function CitizenLayout() {
    const { user, logout } = useAuth()
    const navigate = useNavigate()

    const handleLogout = async () => {
        try {
            await logout()
            navigate('/login/citizen', { replace: true })
        } catch (error) {
            console.error('Citizen logout failed:', error)
        }
    }

    const menuItems = [
        {
            path: '/citizen/dashboard',
            label: 'Dashboard',
            icon: '▦'
        },
        {
            path: '/citizen/schedule',
            label: 'Collection Schedule',
            icon: '▤'
        },
        {
            path: '/citizen/tracking',
            label: 'Live Tracking',
            icon: '⌖'
        },
        {
            path: '/citizen/complaints',
            label: 'My Complaints',
            icon: '✉'
        },
        {
            path: '/citizen/profile',
            label: 'My Profile',
            icon: '◉'
        }
    ]

    return (
        <div className="ww-citizen-layout">
            <aside className="ww-citizen-sidebar">
                <div className="ww-citizen-brand">
                    <div className="ww-citizen-brand-icon">W</div>

                    <div>
                        <h2>WasteWise</h2>
                        <span>Citizen Portal</span>
                    </div>
                </div>

                <div className="ww-citizen-menu-label">
                    MAIN MENU
                </div>

                <nav className="ww-citizen-navigation">
                    {menuItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `ww-citizen-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <span className="ww-citizen-nav-icon">
                                {item.icon}
                            </span>

                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="ww-citizen-sidebar-footer">
                    <div className="ww-citizen-user">
                        <div className="ww-citizen-avatar">
                            {user?.fullName?.charAt(0)?.toUpperCase() || 'C'}
                        </div>

                        <div className="ww-citizen-user-info">
                            <strong>{user?.fullName || 'Citizen'}</strong>
                            <span>Citizen</span>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="ww-citizen-logout"
                        onClick={handleLogout}
                    >
                        <span>↪</span>
                        Logout
                    </button>
                </div>
            </aside>

            <main className="ww-citizen-main">
                <header className="ww-citizen-header">
                    <div>
                        <span className="ww-citizen-header-eyebrow">
                            MUNICIPAL WASTE MANAGEMENT
                        </span>

                        <h1>Citizen Portal</h1>
                    </div>

                    <div className="ww-citizen-header-right">
                        <span className="ww-citizen-role-badge">
                            <span className="ww-citizen-online-dot"></span>
                            CITIZEN
                        </span>
                    </div>
                </header>

                <section className="ww-citizen-content">
                    <Outlet />
                </section>
            </main>
        </div>
    )
}

export default CitizenLayout
