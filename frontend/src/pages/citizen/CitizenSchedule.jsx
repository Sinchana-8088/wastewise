
import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'

const WEEKDAY_ORDER = [
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
]

function formatWeekday(day) {
    if (!day) return 'Unknown'

    return day.charAt(0) + day.slice(1).toLowerCase()
}

function formatTime(time) {
    if (!time) return 'Not specified'

    const [hours, minutes] = time.split(':')
    const date = new Date()

    date.setHours(Number(hours), Number(minutes), 0, 0)

    return date.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    })
}

function CitizenSchedule() {
    const [schedules, setSchedules] = useState([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [error, setError] = useState('')

    const fetchSchedules = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true)
            } else {
                setLoading(true)
            }

            setError('')

            const response = await api.get('/schedules/me')

            const scheduleData = Array.isArray(response.data)
                ? response.data
                : []

            const sortedSchedules = [...scheduleData].sort((a, b) => {
                return WEEKDAY_ORDER.indexOf(a.weekday) -
                    WEEKDAY_ORDER.indexOf(b.weekday)
            })

            setSchedules(sortedSchedules)
        } catch (err) {
            console.error('Error fetching citizen schedules:', err)

            setError(
                err.response?.data?.message ||
                'Unable to load your collection schedule. Please try again.'
            )
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }, [])

	useEffect(() => {
	    const timer = setTimeout(() => {
	        fetchSchedules()
	    }, 0)

	    return () => clearTimeout(timer)
	}, [fetchSchedules])

    const areaName = schedules[0]?.areaName
    const routeName = schedules[0]?.routeName
    const areaId = schedules[0]?.areaId

    return (
        <div className="container-fluid p-0 citizen-schedule-page">

            {/* Page heading */}
            <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">

                <div>
                    <span className="text-success small fw-bold">
                        CITIZEN PORTAL
                    </span>

                    <h2 className="text-white mt-2 mb-2">
                        Collection Schedule
                    </h2>

                    <p className="text-secondary mb-0">
                        View the weekly waste collection days and timings
                        assigned to your registered area.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn citizen-schedule-refresh"
                    onClick={() => fetchSchedules(true)}
                    disabled={loading || refreshing}
                >
                    <span className={refreshing ? 'citizen-refresh-spin' : ''}>
                        ↻
                    </span>
                    {' '}
                    {refreshing ? 'Refreshing...' : 'Refresh'}
                </button>

            </div>

            {/* Loading */}
            {loading && (
                <div className="citizen-schedule-card p-5 text-center">
                    <div
                        className="spinner-border text-success mb-3"
                        role="status"
                    />

                    <p className="text-secondary mb-0">
                        Loading your collection schedule...
                    </p>
                </div>
            )}

            {/* Error */}
            {!loading && error && (
                <div className="citizen-schedule-card p-4">
                    <div className="text-danger fw-semibold mb-2">
                        Unable to load schedule
                    </div>

                    <p className="text-secondary mb-3">
                        {error}
                    </p>

                    <button
                        type="button"
                        className="btn btn-success"
                        onClick={() => fetchSchedules()}
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Schedule loaded */}
            {!loading && !error && (
                <>
                    {/* Area and route information */}
                    {schedules.length > 0 && (
                        <div className="row g-3 mb-4">

                            <div className="col-md-6">
                                <div className="citizen-schedule-card p-4 h-100">
                                    <div className="citizen-schedule-info-icon">
                                        ▦
                                    </div>

                                    <span className="citizen-schedule-label">
                                        YOUR COLLECTION AREA
                                    </span>

                                    <h4 className="text-white mt-2 mb-1">
                                        {areaName}
                                    </h4>

                                    <span className="text-secondary small">
                                        Area ID: {areaId}
                                    </span>
                                </div>
                            </div>

                            <div className="col-md-6">
                                <div className="citizen-schedule-card p-4 h-100">
                                    <div className="citizen-schedule-info-icon">
                                        ⌖
                                    </div>

                                    <span className="citizen-schedule-label">
                                        ASSIGNED COLLECTION ROUTE
                                    </span>

                                    <h4 className="text-white mt-2 mb-1">
                                        {routeName}
                                    </h4>

                                    <span className="text-secondary small">
                                        Route ID: {schedules[0]?.routeId}
                                    </span>
                                </div>
                            </div>

                        </div>
                    )}

                    {/* Weekly schedule */}
                    <div className="citizen-schedule-card p-4 mb-4">

                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
                            <div>
                                <h5 className="text-white mb-1">
                                    Weekly Collection Days
                                </h5>

                                <p className="text-secondary small mb-0">
                                    Your recurring collection timetable
                                </p>
                            </div>

                            {schedules.length > 0 && (
                                <span className="citizen-schedule-count">
                                    {schedules.length} collection day
                                    {schedules.length !== 1 ? 's' : ''}
                                </span>
                            )}
                        </div>

                        {schedules.length === 0 ? (
                            <div className="citizen-schedule-empty text-center py-5">
                                <div className="citizen-schedule-empty-icon">
                                    ▦
                                </div>

                                <h5 className="text-white mt-3">
                                    No Collection Schedule Assigned
                                </h5>

                                <p className="text-secondary mb-0">
                                    There is currently no active weekly
                                    collection schedule for your area.
                                    Please check again later.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="table-responsive">
                                    <table className="table citizen-schedule-table align-middle mb-0">
                                        <thead>
                                            <tr>
                                                <th>DAY</th>
                                                <th>COLLECTION TIME</th>
                                                <th>STATUS</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {schedules.map((schedule) => (
                                                <tr key={schedule.scheduleId}>
                                                    <td>
                                                        <span className="citizen-schedule-day">
                                                            {formatWeekday(schedule.weekday)}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <span className="citizen-schedule-time">
                                                            {formatTime(schedule.startTime)}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <span className="citizen-schedule-active">
                                                            ACTIVE
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="citizen-schedule-note mt-4">
                                    <span className="text-success fw-bold">
                                        Note:
                                    </span>
                                    <span className="text-secondary">
                                        {' '}These are your regular weekly
                                        collection timings. Specific date
                                        changes or cancellations may be
                                        communicated separately.
                                    </span>
                                </div>
                            </>
                        )}

                    </div>
                </>
            )}

        </div>
    )
}

export default CitizenSchedule
