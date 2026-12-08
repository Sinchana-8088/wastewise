
import { useCallback, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'

import { useAuth } from '../context/useAuth'
import { useLanguage } from '../context/useLanguage'
import { translations } from '../i18n/translations'
import api from '../services/api'

import '../styles/driver/DriverLayout.css'

function DriverLayout() {

    const { user, logout } = useAuth()
    const { language } = useLanguage()
    const navigate = useNavigate()

    const t = translations[language] || translations.en

    const [notifications, setNotifications] = useState([])
    const [unreadCount, setUnreadCount] = useState(0)
    const [notificationOpen, setNotificationOpen] = useState(false)
    const [notificationLoading, setNotificationLoading] = useState(false)
    const [notificationError, setNotificationError] = useState('')

    const notificationRef = useRef(null)

    // Fetch notifications and unread count.
    const fetchNotifications = useCallback(async () => {

        try {

            const [notificationsResponse, countResponse] = await Promise.all([
                api.get('/driver-notifications'),
                api.get('/driver-notifications/unread-count')
            ])

            setNotifications(
                Array.isArray(notificationsResponse.data)
                    ? notificationsResponse.data
                    : []
            )

            setUnreadCount(
                Number(countResponse.data?.unreadCount || 0)
            )

            setNotificationError('')

        } catch (error) {

            console.error('Unable to fetch driver notifications:', error)

            setNotificationError(
                'Unable to load notifications. Please try again.'
            )

        } finally {

            setNotificationLoading(false)

        }

    }, [])

    // Load notifications and refresh them every 30 seconds.
    useEffect(() => {

        let isActive = true

        const loadNotifications = async () => {

            if (isActive) {
                setNotificationLoading(true)
            }

            await fetchNotifications()

        }

        loadNotifications()

        const intervalId = window.setInterval(() => {

            if (isActive) {
                fetchNotifications()
            }

        }, 30000)

        return () => {

            isActive = false
            window.clearInterval(intervalId)

        }

    }, [fetchNotifications])

    // Close the notification panel when clicking outside it.
    useEffect(() => {

        const handleOutsideClick = (event) => {

            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setNotificationOpen(false)
            }

        }

        document.addEventListener('mousedown', handleOutsideClick)

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick)
        }

    }, [])

    const handleLogout = async () => {

        try {

            await logout()

            navigate('/login/driver', { replace: true })

        } catch (error) {

            console.error('Driver logout failed:', error)

        }

    }

    // Format notification date and time.
    const formatNotificationDate = (dateString) => {

        if (!dateString) {
            return 'Date unavailable'
        }

        const date = new Date(dateString)

        if (Number.isNaN(date.getTime())) {
            return 'Date unavailable'
        }

        return date.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        })

    }

    // Mark a notification as read.
    const handleMarkAsRead = async (notificationId) => {

        try {

            await api.patch(
                `/driver-notifications/${notificationId}/read`
            )

            setNotifications(previous =>
                previous.map(notification =>
                    notification.notificationId === notificationId
                        ? { ...notification, isRead: true }
                        : notification
                )
            )

            setUnreadCount(previous => Math.max(0, previous - 1))

        } catch (error) {

            console.error('Unable to mark notification as read:', error)

        }

    }

    // Open an assigned run after selecting a notification.
    const handleNotificationClick = async (notification) => {

        if (!notification.isRead) {
            await handleMarkAsRead(notification.notificationId)
        }

        setNotificationOpen(false)

        navigate('/driver/assigned-runs')

    }

    const handleNotificationToggle = () => {

        const willOpen = !notificationOpen

        setNotificationOpen(willOpen)

        if (willOpen) {
            fetchNotifications()
        }

    }

    return (

        <div className="ww-driver-layout">

            {/* Sidebar */}

            <aside className="ww-driver-sidebar">

                <div className="ww-driver-brand">

                    <div className="ww-driver-brand-icon">
                        W
                    </div>

                    <div>
                        <h2>WasteWise</h2>
                        <span>{t.driverPortal || 'Driver Portal'}</span>
                    </div>

                </div>

                <div className="ww-driver-menu-label">
                    {t.mainMenu}
                </div>

                <nav className="ww-driver-navigation">

                    <NavLink
                        to="/driver/dashboard"
                        className={({ isActive }) =>
                            `ww-driver-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-driver-nav-icon">▦</span>
                        <span>{t.dashboard}</span>
                    </NavLink>

                    <NavLink
                        to="/driver/assigned-runs"
                        className={({ isActive }) =>
                            `ww-driver-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-driver-nav-icon">▤</span>
                        <span>{t.myAssignedRuns || 'My Assigned Runs'}</span>
                    </NavLink>

                    <NavLink
                        to="/driver/profile"
                        className={({ isActive }) =>
                            `ww-driver-nav-link ${isActive ? 'active' : ''}`
                        }
                    >
                        <span className="ww-driver-nav-icon">◉</span>
                        <span>{t.myProfile || 'My Profile'}</span>
                    </NavLink>

                </nav>

                <div className="ww-driver-sidebar-footer">

                    <div className="ww-driver-user">

                        <div className="ww-driver-avatar">
                            {user?.fullName?.charAt(0)?.toUpperCase() || 'D'}
                        </div>

                        <div className="ww-driver-user-info">
                            <strong>{user?.fullName || t.driver}</strong>
                            <span>{t.driver || 'Driver'}</span>
                        </div>

                    </div>

                    <button
                        type="button"
                        className="ww-driver-logout"
                        onClick={handleLogout}
                    >
                        <span>↪</span>
                        {t.logout}
                    </button>

                </div>

            </aside>

            {/* Main content */}

            <main className="ww-driver-main">

                <header className="ww-driver-header">

                    <div>

                        <span className="ww-driver-header-eyebrow">
                            {t.municipalManagement}
                        </span>

                        <h1>
                            {t.driverPortal || 'Driver Portal'}
                        </h1>

                    </div>

                    <div className="ww-driver-header-right">

                        {/* Notification bell */}

                        <div
                            className="ww-driver-notification-wrapper"
                            ref={notificationRef}
                        >

                            <button
                                type="button"
                                className="ww-driver-notification-button"
                                onClick={handleNotificationToggle}
                                aria-label={`Notifications, ${unreadCount} unread`}
                                aria-expanded={notificationOpen}
                            >

                                <span className="ww-driver-bell-icon">
                                    ♧
                                </span>

                                {unreadCount > 0 && (

                                    <span className="ww-driver-notification-count">
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>

                                )}

                            </button>

                            {notificationOpen && (

                                <div className="ww-driver-notification-panel">

                                    <div className="ww-driver-notification-heading">

                                        <div>
                                            <h3>Notifications</h3>
                                            <span>
                                                {unreadCount} unread
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={fetchNotifications}
                                            title="Refresh notifications"
                                            aria-label="Refresh notifications"
                                        >
                                            ↻
                                        </button>

                                    </div>

                                    {notificationError ? (

                                        <div className="ww-driver-notification-empty">

                                            <p>{notificationError}</p>

                                            <button
                                                type="button"
                                                onClick={fetchNotifications}
                                            >
                                                Retry
                                            </button>

                                        </div>

                                    ) : notificationLoading && notifications.length === 0 ? (

                                        <div className="ww-driver-notification-empty">
                                            Loading notifications...
                                        </div>

                                    ) : notifications.length === 0 ? (

                                        <div className="ww-driver-notification-empty">

                                            <span>♧</span>

                                            <strong>No notifications yet</strong>

                                            <p>
                                                Schedule updates and collection assignments will appear here.
                                            </p>

                                        </div>

                                    ) : (

                                        <div className="ww-driver-notification-list">

                                            {notifications.map(notification => (

                                                <div
                                                    key={notification.notificationId}
                                                    className={`ww-driver-notification-item ${
                                                        notification.isRead ? 'read' : 'unread'
                                                    }`}
                                                >

                                                    <button
                                                        type="button"
                                                        className="ww-driver-notification-content"
                                                        onClick={() =>
                                                            handleNotificationClick(notification)
                                                        }
                                                    >

                                                        <div className="ww-driver-notification-item-top">

                                                            <strong>
                                                                {notification.title}
                                                            </strong>

                                                            {!notification.isRead && (
                                                                <span className="ww-driver-unread-dot"></span>
                                                            )}

                                                        </div>

                                                        <p>
                                                            {notification.message}
                                                        </p>

                                                        <small>
                                                            {formatNotificationDate(notification.createdAt)}
                                                        </small>

                                                    </button>

                                                    {!notification.isRead && (

                                                        <button
                                                            type="button"
                                                            className="ww-driver-mark-read"
                                                            onClick={() =>
                                                                handleMarkAsRead(
                                                                    notification.notificationId
                                                                )
                                                            }
                                                        >
                                                            Mark as read
                                                        </button>

                                                    )}

                                                </div>

                                            ))}

                                        </div>

                                    )}

                                    <div className="ww-driver-notification-footer">

                                        <span>
                                            Updates refresh automatically every 30 seconds.
                                        </span>

                                    </div>

                                </div>

                            )}

                        </div>

                        <span className="ww-driver-role-badge">
                            <span className="ww-driver-online-dot"></span>
                            DRIVER
                        </span>

                    </div>

                </header>

                <section className="ww-driver-content">
                    <Outlet />
                </section>

            </main>

        </div>

    )

}

export default DriverLayout
