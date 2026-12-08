
import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import '../../styles/driver/AssignedRuns.css'

function AssignedRuns() {
    const [driver, setDriver] = useState(null)
    const [runs, setRuns] = useState([])
    const [activeFilter, setActiveFilter] = useState('ALL')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const today = new Date()
    const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0')
    ].join('-')

    const fetchAssignedRuns = useCallback(async () => {
        try {
            // Fetch the logged-in Driver's profile
            const driverResponse = await api.get('/drivers/me')
            const driverData = driverResponse.data

            if (!driverData?.driverId) {
                throw new Error('Driver information could not be found.')
            }

            setDriver(driverData)

            // Fetch runs assigned to this Driver
            const runsResponse = await api.get(
                `/service-runs/driver/${driverData.driverId}`
            )

            setRuns(Array.isArray(runsResponse.data) ? runsResponse.data : [])
            setError('')
        } catch (err) {
            console.error('Error fetching assigned runs:', err)

            setError(
                err.response?.data?.message ||
                err.message ||
                'Unable to load your assigned runs. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        let isActive = true

        Promise.resolve().then(() => {
            if (isActive) {
                fetchAssignedRuns()
            }
        })

        return () => {
            isActive = false
        }
    }, [fetchAssignedRuns])

    const filteredRuns = useMemo(() => {
        let result = [...runs]

        if (activeFilter === 'TODAY') {
            result = result.filter(
                run => run.serviceDate === todayString
            )
        } else if (activeFilter === 'UPCOMING') {
            result = result.filter(
                run => run.serviceDate > todayString
            )
        } else if (activeFilter === 'PREVIOUS') {
            result = result.filter(
                run => run.serviceDate < todayString
            )
        }

        return result.sort((a, b) => {
            const dateComparison = a.serviceDate.localeCompare(b.serviceDate)

            if (dateComparison !== 0) {
                return dateComparison
            }

            return (a.plannedStartTime || '').localeCompare(
                b.plannedStartTime || ''
            )
        })
    }, [runs, activeFilter, todayString])

    const formatDate = (dateString) => {
        if (!dateString) return 'Not available'

        const [year, month, day] = dateString.split('-')
        const date = new Date(
            Number(year),
            Number(month) - 1,
            Number(day)
        )

        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
    }

    const formatTime = (timeString) => {
        if (!timeString) return 'Not recorded'

        const [hours, minutes] = timeString.split(':')
        const date = new Date()
        date.setHours(Number(hours), Number(minutes), 0, 0)

        return date.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        })
    }

    const getStatusClass = (status) => {
        switch (status) {
            case 'PLANNED':
                return 'status-planned'
            case 'READY':
                return 'status-ready'
            case 'IN_PROGRESS':
                return 'status-in-progress'
            case 'COMPLETED':
                return 'status-completed'
            case 'DELAYED':
                return 'status-delayed'
            case 'DISRUPTED':
                return 'status-disrupted'
            case 'CANCELLED':
                return 'status-cancelled'
            default:
                return 'status-default'
        }
    }

    const formatStatus = (status) => {
        if (!status) return 'Unknown'

        return status
            .toLowerCase()
            .replaceAll('_', ' ')
            .replace(/\b\w/g, letter => letter.toUpperCase())
    }

    const getFilterCount = (filter) => {
        if (filter === 'ALL') return runs.length

        if (filter === 'TODAY') {
            return runs.filter(run => run.serviceDate === todayString).length
        }

        if (filter === 'UPCOMING') {
            return runs.filter(run => run.serviceDate > todayString).length
        }

        if (filter === 'PREVIOUS') {
            return runs.filter(run => run.serviceDate < todayString).length
        }

        return 0
    }

    if (loading) {
        return (
            <div className="assigned-runs-page">
                <div className="assigned-runs-loading">
                    <div className="spinner-border text-success" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <p>Loading your assigned runs...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="assigned-runs-page">

            <div className="assigned-runs-header">
                <div>
                    <h2>My Assigned Runs</h2>
                    <p>View and track your waste collection assignments.</p>
                    {driver && (
                        <small>
                            Driver ID: {driver.driverId}
                        </small>
                    )}
                </div>

                <button
                    type="button"
                    className="btn btn-outline-success"
					onClick={() => {
					    setLoading(true)
					    setError('')
					    fetchAssignedRuns()
					}}
                >
                    <i className="bi bi-arrow-clockwise"></i> Refresh
                </button>
            </div>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger ms-3"
						onClick={() => {
						    setLoading(true)
						    setError('')
						    fetchAssignedRuns()
						}}
                    >
                        Retry
                    </button>
                </div>
            )}

            <div className="assigned-runs-summary">
                <div className="assigned-summary-card">
                    <span className="summary-label">Total Runs</span>
                    <strong>{runs.length}</strong>
                </div>

                <div className="assigned-summary-card">
                    <span className="summary-label">Today's Runs</span>
                    <strong>{getFilterCount('TODAY')}</strong>
                </div>

                <div className="assigned-summary-card">
                    <span className="summary-label">Upcoming Runs</span>
                    <strong>{getFilterCount('UPCOMING')}</strong>
                </div>

                <div className="assigned-summary-card">
                    <span className="summary-label">Completed Runs</span>
                    <strong>
                        {runs.filter(run => run.runStatus === 'COMPLETED').length}
                    </strong>
                </div>
            </div>

            <div className="assigned-runs-filters">
                {[
                    { value: 'ALL', label: 'All Runs' },
                    { value: 'TODAY', label: 'Today' },
                    { value: 'UPCOMING', label: 'Upcoming' },
                    { value: 'PREVIOUS', label: 'Previous' }
                ].map(filter => (
                    <button
                        key={filter.value}
                        type="button"
                        className={`assigned-filter-button ${activeFilter === filter.value ? 'active' : ''
                            }`}
                        onClick={() => setActiveFilter(filter.value)}
                    >
                        {filter.label}
                        <span>{getFilterCount(filter.value)}</span>
                    </button>
                ))}
            </div>

            <div className="assigned-runs-list">
                {filteredRuns.length === 0 ? (
                    <div className="assigned-runs-empty">
                        <i className="bi bi-calendar2-check"></i>
                        <h5>No Assigned Runs Found</h5>
                        <p>
                            There are no runs available for this filter.
                        </p>
                    </div>
                ) : (
                    filteredRuns.map(run => (
                        <div
                            className="assigned-run-card"
                            key={run.serviceRunId}
                        >
                            <div className="assigned-run-card-header">
                                <div>
                                    <h5>
                                        Collection Run #{run.serviceRunId}
                                    </h5>
                                    <span className="assigned-run-date">
                                        <i className="bi bi-calendar3"></i>
                                        {' '}
                                        {formatDate(run.serviceDate)}
                                    </span>
                                </div>

                                <span
                                    className={`assigned-run-status ${getStatusClass(run.runStatus)}`}
                                >
                                    {formatStatus(run.runStatus)}
                                </span>
                            </div>

                            <div className="assigned-run-details">
                                <div className="assigned-run-detail">
                                    <span>Vehicle ID</span>
                                    <strong>
                                        {run.vehicleId ?? 'Not assigned'}
                                    </strong>
                                </div>

                                <div className="assigned-run-detail">
                                    <span>Planned Start</span>
                                    <strong>
                                        {formatTime(run.plannedStartTime)}
                                    </strong>
                                </div>

                                <div className="assigned-run-detail">
                                    <span>Actual Departure</span>
                                    <strong>
                                        {formatTime(run.actualDepartureTime)}
                                    </strong>
                                </div>

                                <div className="assigned-run-detail">
                                    <span>Actual Start</span>
                                    <strong>
                                        {formatTime(run.actualStartTime)}
                                    </strong>
                                </div>

                                <div className="assigned-run-detail">
                                    <span>Actual End</span>
                                    <strong>
                                        {formatTime(run.actualEndTime)}
                                    </strong>
                                </div>
                            </div>

                            {run.runStatus === 'CANCELLED' && (
                                <div className="assigned-run-message cancelled-message">
                                    This collection run has been cancelled.
                                </div>
                            )}

                            {run.runStatus === 'DISRUPTED' && (
                                <div className="assigned-run-message disrupted-message">
                                    This collection run has been disrupted.
                                    Check with the Admin for further instructions.
                                </div>
                            )}

                            {run.runStatus === 'DELAYED' && (
                                <div className="assigned-run-message delayed-message">
                                    This collection run has been marked as delayed.
                                </div>
                            )}

                            {run.runStatus === 'PLANNED' && (
                                <div className="assigned-run-message planned-message">
                                    This run is planned and is waiting to be marked ready.
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}

export default AssignedRuns
