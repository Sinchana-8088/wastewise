
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import api from '../../services/api'

function DriverDashboard() {
    const navigate = useNavigate()
    const { user } = useAuth()

    const [driver, setDriver] = useState(null)
    const [runs, setRuns] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [actionLoading, setActionLoading] = useState(null)
    const [gpsSharing, setGpsSharing] = useState(false)
    const [gpsMessage, setGpsMessage] = useState('')

    const watchIdRef = useRef(null)

    // Get today's date in YYYY-MM-DD format
    const getLocalDate = () => {
        const now = new Date()
        const year = now.getFullYear()
        const month = String(now.getMonth() + 1).padStart(2, '0')
        const day = String(now.getDate()).padStart(2, '0')

        return `${year}-${month}-${day}`
    }

    const today = getLocalDate()

    // Fetch Driver profile and assigned service runs
    const fetchDashboard = useCallback(async () => {
        try {
            setError('')

            const profileResponse = await api.get('/drivers/me')
            const driverData = profileResponse.data

            if (!driverData?.driverId) {
                throw new Error('Driver profile not found.')
            }

            setDriver(driverData)

            const runsResponse = await api.get(
                `/service-runs/driver/${driverData.driverId}`
            )

            setRuns(
                Array.isArray(runsResponse.data)
                    ? runsResponse.data
                    : []
            )
        } catch (err) {
            console.error('Driver dashboard error:', err)

            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to load your dashboard. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }, [])

    // Load dashboard when component mounts
	useEffect(() => {
	    let isMounted = true

	    const loadDashboard = async () => {
	        if (!isMounted) return

	        await fetchDashboard()
	    }

	    const timerId = setTimeout(() => {
	        void loadDashboard()
	    }, 0)

	    return () => {
	        isMounted = false
	        clearTimeout(timerId)

	        if (
	            watchIdRef.current !== null &&
	            navigator.geolocation
	        ) {
	            navigator.geolocation.clearWatch(
	                watchIdRef.current
	            )

	            watchIdRef.current = null
	        }
	    }
	}, [fetchDashboard])


    const todayRuns = runs.filter(
        run => run.serviceDate === today
    )

    const completedRuns = runs.filter(
        run => run.runStatus === 'COMPLETED'
    )

    // Format time
    const formatTime = (time) => {
        if (!time) return 'Not recorded'

        const [hours, minutes] = time.split(':')

        const date = new Date()
        date.setHours(Number(hours), Number(minutes), 0, 0)

        return date.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    // Format date
    const formatDate = (date) => {
        if (!date) return 'Not available'

        return new Date(`${date}T00:00:00`).toLocaleDateString(
            'en-IN',
            {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            }
        )
    }

    // Update collection status
    const updateRunStatus = async (run, newStatus) => {
        if (!driver?.driverId) return

        const actionId = run.serviceRunId

        try {
            setActionLoading(actionId)
            setError('')

            await api.patch(
                `/service-runs/driver/${driver.driverId}/runs/${run.serviceRunId}/status`,
                null,
                {
                    params: {
                        runStatus: newStatus
                    }
                }
            )

            await fetchDashboard()
        } catch (err) {
            console.error('Run status update error:', err)

            setError(
                err.response?.data?.message ||
                'Unable to update collection status.'
            )
        } finally {
            setActionLoading(null)
        }
    }

    // Stop GPS sharing
    const stopGpsSharing = () => {
        if (
            watchIdRef.current !== null &&
            navigator.geolocation
        ) {
            navigator.geolocation.clearWatch(
                watchIdRef.current
            )
            watchIdRef.current = null
        }

        setGpsSharing(false)
        setGpsMessage('GPS sharing stopped.')
    }

    // Start GPS sharing
    const startGpsSharing = () => {
        if (!navigator.geolocation) {
            setGpsMessage(
                'GPS is not supported by this browser.'
            )
            return
        }

        const activeRun = todayRuns.find(
            run => run.runStatus === 'IN_PROGRESS'
        )

        if (!activeRun) {
            setGpsMessage(
                'Start a collection before sharing GPS.'
            )
            return
        }

        if (watchIdRef.current !== null) {
            return
        }

        setGpsMessage('Requesting location permission...')

        const watchId = navigator.geolocation.watchPosition(
            async (position) => {
                try {
                    const payload = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude
                    }

                    if (position.coords.speed !== null) {
                        payload.speed = position.coords.speed
                    }

                    await api.post(
                        '/tracking/location',
                        payload
                    )

                    setGpsMessage(
                        'Your location is being shared.'
                    )
                } catch (err) {
                    console.error('GPS update error:', err)

                    setGpsMessage(
                        err.response?.data?.message ||
                        'Unable to share your location.'
                    )
                }
            },
            (err) => {
                console.error('GPS permission error:', err)

                setGpsMessage(
                    err.code === 1
                        ? 'Location permission was denied.'
                        : 'Unable to retrieve your location.'
                )

                stopGpsSharing()
            },
            {
                enableHighAccuracy: true,
                maximumAge: 5000,
                timeout: 15000
            }
        )

        watchIdRef.current = watchId
        setGpsSharing(true)
    }

    // Render individual service run
    const renderRunCard = (run) => {
        const isStarting = run.runStatus === 'READY'
        const isInProgress = run.runStatus === 'IN_PROGRESS'

        const isBusy =
            actionLoading === run.serviceRunId

        return (
            <div
                className="card border-0 shadow-sm mb-3"
                key={run.serviceRunId}
                style={{
                    background: '#101d16',
                    borderRadius: '14px'
                }}
            >
                <div className="card-body p-4">

                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
                        <div>
                            <h5 className="text-white mb-1">
                                Service Run #{run.serviceRunId}
                            </h5>

                            <small className="text-secondary">
                                Service date: {formatDate(run.serviceDate)}
                            </small>
                        </div>

                        <span
                            className={`badge ${run.runStatus === 'COMPLETED'
                                    ? 'bg-success'
                                    : run.runStatus === 'IN_PROGRESS'
                                        ? 'bg-primary'
                                        : run.runStatus === 'READY'
                                            ? 'bg-info text-dark'
                                            : 'bg-secondary'
                                }`}
                        >
                            {run.runStatus?.replaceAll('_', ' ')}
                        </span>
                    </div>

                    <div className="row g-3 mb-3">

                        <div className="col-md-6">
                            <small className="text-secondary">
                                Vehicle ID
                            </small>
                            <p className="text-white mb-0">
                                {run.vehicleId ?? 'Not assigned'}
                            </p>
                        </div>

                        <div className="col-md-6">
                            <small className="text-secondary">
                                Planned start
                            </small>
                            <p className="text-white mb-0">
                                {formatTime(run.plannedStartTime)}
                            </p>
                        </div>

                        <div className="col-md-4">
                            <small className="text-secondary">
                                Actual departure
                            </small>
                            <p className="text-white mb-0">
                                {formatTime(run.actualDepartureTime)}
                            </p>
                        </div>

                        <div className="col-md-4">
                            <small className="text-secondary">
                                Actual start
                            </small>
                            <p className="text-white mb-0">
                                {formatTime(run.actualStartTime)}
                            </p>
                        </div>

                        <div className="col-md-4">
                            <small className="text-secondary">
                                Actual end
                            </small>
                            <p className="text-white mb-0">
                                {formatTime(run.actualEndTime)}
                            </p>
                        </div>

                    </div>

                    {isStarting && (
                        <button
                            className="btn btn-success"
                            disabled={isBusy}
                            onClick={() =>
                                updateRunStatus(run, 'IN_PROGRESS')
                            }
                        >
                            {isBusy
                                ? 'Starting...'
                                : 'Start Collection'}
                        </button>
                    )}

                    {isInProgress && (
                        <button
                            className="btn btn-primary"
                            disabled={isBusy}
                            onClick={() =>
                                updateRunStatus(run, 'COMPLETED')
                            }
                        >
                            {isBusy
                                ? 'Completing...'
                                : 'Complete Collection'}
                        </button>
                    )}

                    {run.runStatus === 'PLANNED' && (
                        <p className="text-warning small mb-0">
                            Waiting for Admin to mark this run as READY.
                        </p>
                    )}

                    {run.runStatus === 'DELAYED' && (
                        <p className="text-warning small mb-0">
                            This run is delayed. Contact your Admin.
                        </p>
                    )}

                    {run.runStatus === 'DISRUPTED' && (
                        <p className="text-danger small mb-0">
                            This run is disrupted. Contact your Admin.
                        </p>
                    )}

                    {run.runStatus === 'CANCELLED' && (
                        <p className="text-secondary small mb-0">
                            This collection run has been cancelled.
                        </p>
                    )}

                </div>
            </div>
        )
    }

    // Loading screen
    if (loading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-success" />

                <p className="text-secondary mt-3">
                    Loading your dashboard...
                </p>
            </div>
        )
    }

    return (
        <div className="container-fluid p-0">

            {/* Dashboard heading */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">

                <div>
                    <span className="text-success small fw-bold">
                        DRIVER OVERVIEW
                    </span>

                    <h2 className="text-white mt-2">
                        Driver Dashboard
                    </h2>

                    <p className="text-secondary mb-0">
                        Welcome, {user?.fullName || 'Driver'}.
                        Here are your assigned collection activities.
                    </p>
                </div>

                <button
                    className="btn btn-outline-success"
                    onClick={() => navigate('/')}
                >
                    Back to Home
                </button>

            </div>

            {/* Error message */}
            {error && (
                <div className="alert alert-danger">
                    {error}

                    <button
                        className="btn btn-sm btn-outline-danger ms-3"
                        onClick={() => {
                            setLoading(true)
                            void fetchDashboard()
                        }}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Dashboard summary */}
            <div className="row g-3 mb-4">

                <div className="col-md-4">
                    <div
                        className="card border-0 h-100"
                        style={{ background: '#101d16' }}
                    >
                        <div className="card-body">
                            <p className="text-secondary mb-2">
                                Total assigned runs
                            </p>

                            <h3 className="text-white">
                                {runs.length}
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div
                        className="card border-0 h-100"
                        style={{ background: '#101d16' }}
                    >
                        <div className="card-body">
                            <p className="text-secondary mb-2">
                                Today's runs
                            </p>

                            <h3 className="text-white">
                                {todayRuns.length}
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div
                        className="card border-0 h-100"
                        style={{ background: '#101d16' }}
                    >
                        <div className="card-body">
                            <p className="text-secondary mb-2">
                                Completed runs
                            </p>

                            <h3 className="text-white">
                                {completedRuns.length}
                            </h3>
                        </div>
                    </div>
                </div>

            </div>

            {/* GPS sharing */}
            <div
                className="card border-0 mb-4"
                style={{
                    background: '#101d16',
                    borderRadius: '14px'
                }}
            >
                <div className="card-body p-4">

                    <h5 className="text-white mb-2">
                        GPS Location Sharing
                    </h5>

                    <p className="text-secondary small">
                        Share your current location while carrying
                        out an active collection run.
                    </p>

                    {!gpsSharing ? (
                        <button
                            className="btn btn-outline-success"
                            onClick={startGpsSharing}
                            disabled={!todayRuns.some(
                                run => run.runStatus === 'IN_PROGRESS'
                            )}
                        >
                            Start GPS Sharing
                        </button>
                    ) : (
                        <button
                            className="btn btn-outline-danger"
                            onClick={stopGpsSharing}
                        >
                            Stop GPS Sharing
                        </button>
                    )}

                    {gpsMessage && (
                        <p className="small text-info mt-2 mb-0">
                            {gpsMessage}
                        </p>
                    )}

                </div>
            </div>

            {/* Today's runs */}
            <div className="mb-4">

                <h4 className="text-white mb-3">
                    Today's Assigned Runs
                </h4>

                {todayRuns.length === 0 ? (
                    <div
                        className="card border-0"
                        style={{ background: '#101d16' }}
                    >
                        <div className="card-body p-4">
                            <p className="text-secondary mb-0">
                                No collection runs are assigned for today.
                            </p>
                        </div>
                    </div>
                ) : (
                    todayRuns.map(renderRunCard)
                )}

            </div>

            {/* All assigned runs */}
            <div>

                <h4 className="text-white mb-3">
                    All Assigned Runs
                </h4>

                {runs.length === 0 ? (
                    <div
                        className="card border-0"
                        style={{ background: '#101d16' }}
                    >
                        <div className="card-body p-4">
                            <p className="text-secondary mb-0">
                                You do not have any assigned collection runs yet.
                            </p>
                        </div>
                    </div>
                ) : (
                    runs.map(renderRunCard)
                )}

            </div>

        </div>
    )
}

export default DriverDashboard
