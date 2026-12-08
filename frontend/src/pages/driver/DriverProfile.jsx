import { useEffect, useState } from 'react'
import api from '../../services/api'
import '../../styles/driver/DriverProfile.css'

function DriverProfile() {
    const [user, setUser] = useState(null)
    const [driver, setDriver] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                setLoading(true)
                setError('')

                const [userResponse, driverResponse] = await Promise.all([
                    api.get('/users/me'),
                    api.get('/drivers/me')
                ])

                setUser(userResponse.data)
                setDriver(driverResponse.data)
            } catch (err) {
                console.error('Error fetching driver profile:', err)

                setError(
                    err.response?.data?.message ||
                    'Unable to load your profile. Please try again.'
                )
            } finally {
                setLoading(false)
            }
        }

        fetchProfile()
    }, [])

    const getInitials = (name) => {
        if (!name) return 'D'

        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join('')
    }

    const formatDate = (date) => {
        if (!date) return 'Not available'

        const parsedDate = new Date(date)

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Not available'
        }

        return parsedDate.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        })
    }

    if (loading) {
        return (
            <div className="driver-profile-page">
                <div className="profile-loading">
                    <div className="profile-spinner"></div>
                    <p>Loading your profile...</p>
                </div>
            </div>
        )
    }

    if (error || !user || !driver) {
        return (
            <div className="driver-profile-page">
                <div className="profile-error">
                    <h3>Unable to load profile</h3>
                    <p>{error || 'Profile information is unavailable.'}</p>

                    <button
                        className="profile-retry-btn"
                        onClick={() => window.location.reload()}
                    >
                        Try Again
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="driver-profile-page">

            {/* Page Heading */}
            <div className="profile-page-heading">
                <div>
                    <h2>My Profile</h2>
                    <p>View your personal and employment information</p>
                </div>
            </div>

            {/* Profile Header */}
            <div className="driver-profile-header">

                <div className="profile-avatar">
                    {getInitials(user.fullName)}
                </div>

                <div className="profile-header-info">
                    <h2>{user.fullName}</h2>
                    <p>{user.email}</p>

                    <span className="profile-role-badge">
                        Driver
                    </span>
                </div>

                <div className="profile-account-status">
                    <span
                        className={
                            user.isActive
                                ? 'status-indicator active'
                                : 'status-indicator inactive'
                        }
                    ></span>

                    {user.isActive ? 'Account Active' : 'Account Inactive'}
                </div>

            </div>

            {/* Personal Information */}
            <section className="profile-section">

                <div className="profile-section-heading">
                    <div>
                        <h3>Personal Information</h3>
                        <p>Your registered account details</p>
                    </div>
                </div>

                <div className="profile-details-grid">

                    <div className="profile-detail-item">
                        <span>Full Name</span>
                        <strong>{user.fullName || 'Not available'}</strong>
                    </div>

                    <div className="profile-detail-item">
                        <span>Email Address</span>
                        <strong>{user.email || 'Not available'}</strong>
                    </div>

                    <div className="profile-detail-item">
                        <span>Phone Number</span>
                        <strong>{user.phone || 'Not available'}</strong>
                    </div>

                    <div className="profile-detail-item">
                        <span>User ID</span>
                        <strong>#{user.userId}</strong>
                    </div>

                    <div className="profile-detail-item">
                        <span>Account Role</span>
                        <strong>{user.role || 'DRIVER'}</strong>
                    </div>

                    <div className="profile-detail-item">
                        <span>Account Created</span>
                        <strong>{formatDate(user.createdAt)}</strong>
                    </div>

                </div>
            </section>

            {/* Driver Information */}
            <section className="profile-section">

                <div className="profile-section-heading">
                    <div>
                        <h3>Employment Information</h3>
                        <p>Your official driver details</p>
                    </div>
                </div>

                <div className="profile-details-grid">

                    <div className="profile-detail-item">
                        <span>Driver ID</span>
                        <strong>#{driver.driverId}</strong>
                    </div>

                    <div className="profile-detail-item">
                        <span>License Number</span>
                        <strong>{driver.licenseNumber || 'Not available'}</strong>
                    </div>

                    <div className="profile-detail-item">
                        <span>Employment Status</span>
                        <strong>
                            <span
                                className={
                                    driver.employmentStatus === 'ACTIVE'
                                        ? 'employment-badge active'
                                        : 'employment-badge inactive'
                                }
                            >
                                {driver.employmentStatus || 'Not available'}
                            </span>
                        </strong>
                    </div>

                    <div className="profile-detail-item">
                        <span>Joining Date</span>
                        <strong>{formatDate(driver.joiningDate)}</strong>
                    </div>

                </div>
            </section>

            <div className="profile-information-note">
                <span>ℹ</span>
                <p>
                    Your personal and employment details are managed by the
                    WasteWise administration. Contact your administrator if
                    any information needs to be corrected.
                </p>
            </div>

        </div>
    )
}

export default DriverProfile