
import { useCallback, useEffect, useState } from 'react'

import api from '../../services/api'

import '../../styles/citizen/CitizenProfile.css'

function formatDate(dateValue) {
    if (!dateValue) return 'Not available'

    const date = new Date(dateValue)

    if (Number.isNaN(date.getTime())) return 'Not available'

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    })
}

// Extract the area name from the API response.
function getAreaName(responseData, areaId) {
    if (!responseData) return `Area #${areaId}`

    // Support direct and commonly wrapped API responses.
    const area =
        responseData.area ||
        responseData.data ||
        responseData

    const possibleNameKeys = [
        'areaName',
        'area_name',
        'name',
    ]

    for (const key of possibleNameKeys) {
        if (
            typeof area[key] === 'string' &&
            area[key].trim()
        ) {
            return area[key].trim()
        }
    }

    // Check one additional nested level if present.
    if (area.area) {
        for (const key of possibleNameKeys) {
            if (
                typeof area.area[key] === 'string' &&
                area.area[key].trim()
            ) {
                return area.area[key].trim()
            }
        }
    }

    console.warn(
        'Area name not found in API response:',
        responseData
    )

    return `Area #${areaId}`
}

function CitizenProfile() {
    const [profile, setProfile] = useState(null)
    const [areaName, setAreaName] = useState('Not assigned')
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState('')

    const fetchProfile = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true)
            } else {
                setLoading(true)
            }

            setError('')

            // Fetch the currently authenticated citizen.
            const response = await api.get('/users/me')
            const profileData = response.data

            console.log('Citizen profile response:', profileData)

            setProfile(profileData)
            setAreaName('Not assigned')

            // Fetch the citizen's assigned area.
            if (profileData?.areaId) {
                try {
                    const areaResponse = await api.get(
                        `/areas/${profileData.areaId}`
                    )

                    console.log(
                        'Assigned area API response:',
                        areaResponse.data
                    )

                    setAreaName(
                        getAreaName(
                            areaResponse.data,
                            profileData.areaId
                        )
                    )
                } catch (areaError) {
                    console.error(
                        'Unable to load assigned area:',
                        areaError
                    )

                    setAreaName(`Area #${profileData.areaId}`)
                }
            }
        } catch (requestError) {
            console.error(
                'Unable to load citizen profile:',
                requestError
            )

            setError(
                requestError.response?.data?.message ||
                'Unable to load your profile. Please try again.'
            )
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }, [])

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchProfile()
        }, 0)

        return () => clearTimeout(timer)
    }, [fetchProfile])

    if (loading) {
        return (
            <div className="citizen-profile-page">
                <div className="citizen-profile-message">
                    <div className="spinner-border text-success mb-3" />
                    <p>Loading your profile...</p>
                </div>
            </div>
        )
    }

    if (error && !profile) {
        return (
            <div className="citizen-profile-page">
                <div className="citizen-profile-heading">
                    <span className="citizen-profile-eyebrow">
                        CITIZEN PORTAL
                    </span>
                    <h2>My Profile</h2>
                </div>

                <div className="citizen-profile-error">
                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={() => fetchProfile()}
                    >
                        Try Again
                    </button>
                </div>
            </div>
        )
    }

    if (!profile) return null

    const initials = (profile.fullName || 'Citizen')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('')

    return (
        <div className="citizen-profile-page">

            {/* Page heading */}
            <div className="citizen-profile-heading">
                <div>
                    <span className="citizen-profile-eyebrow">
                        CITIZEN PORTAL
                    </span>

                    <h2>My Profile</h2>

                    <p>
                        View your personal information and account details.
                    </p>
                </div>

                <button
                    type="button"
                    className="citizen-profile-refresh"
                    onClick={() => fetchProfile(true)}
                    disabled={refreshing}
                >
                    {refreshing ? 'Refreshing...' : '↻ Refresh'}
                </button>
            </div>

            {error && (
                <div className="citizen-profile-error">
                    {error}
                </div>
            )}

            {/* Profile overview */}
            <section className="citizen-profile-card citizen-profile-overview">
                <div className="citizen-profile-avatar">
                    {initials}
                </div>

                <div className="citizen-profile-overview-details">
                    <h3>{profile.fullName || 'Citizen'}</h3>

                    <p>
                        {profile.email || 'Email not available'}
                    </p>

                    <span className="citizen-profile-role">
                        {profile.role || 'CITIZEN'}
                    </span>
                </div>

                <span
                    className={`citizen-profile-account-status ${
                        profile.isActive ? 'active' : 'inactive'
                    }`}
                >
                    {profile.isActive
                        ? 'Active Account'
                        : 'Inactive Account'}
                </span>
            </section>

            {/* Personal information */}
            <section className="citizen-profile-card">
                <div className="citizen-profile-section-heading">
                    <div className="citizen-profile-section-icon">
                        ◉
                    </div>

                    <div>
                        <h4>Personal Information</h4>
                        <p>Your registered contact information.</p>
                    </div>
                </div>

                <div className="citizen-profile-details-grid">
                    <div className="citizen-profile-detail">
                        <span>Full Name</span>
                        <strong>
                            {profile.fullName || 'Not available'}
                        </strong>
                    </div>

                    <div className="citizen-profile-detail">
                        <span>Email Address</span>
                        <strong>
                            {profile.email || 'Not available'}
                        </strong>
                    </div>

                    <div className="citizen-profile-detail">
                        <span>Phone Number</span>
                        <strong>
                            {profile.phone || 'Not available'}
                        </strong>
                    </div>

                    <div className="citizen-profile-detail">
                        <span>Assigned Area</span>
                        <strong>{areaName}</strong>
                    </div>
                </div>
            </section>

            {/* Account information */}
            <section className="citizen-profile-card">
                <div className="citizen-profile-section-heading">
                    <div className="citizen-profile-section-icon">
                        ▤
                    </div>

                    <div>
                        <h4>Account Information</h4>
                        <p>Details about your WasteWise account.</p>
                    </div>
                </div>

                <div className="citizen-profile-details-grid">
                    <div className="citizen-profile-detail">
                        <span>Citizen ID</span>
                        <strong>#{profile.userId}</strong>
                    </div>

                    <div className="citizen-profile-detail">
                        <span>Account Type</span>
                        <strong>
                            {profile.role || 'CITIZEN'}
                        </strong>
                    </div>

                    <div className="citizen-profile-detail">
                        <span>Account Created</span>
                        <strong>
                            {formatDate(profile.createdAt)}
                        </strong>
                    </div>

                    <div className="citizen-profile-detail">
                        <span>Account Status</span>
                        <strong>
                            {profile.isActive ? 'Active' : 'Inactive'}
                        </strong>
                    </div>
                </div>
            </section>

            {/* Read-only information */}
            <div className="citizen-profile-note">
                <span>ⓘ</span>

                Your profile information is currently view-only.
                Contact the municipal administrator if your
                registered details need to be corrected.
            </div>

        </div>
    )
}

export default CitizenProfile
