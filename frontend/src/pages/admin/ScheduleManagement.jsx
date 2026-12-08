
import { useEffect, useState } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/useLanguage'
import { translations } from '../../i18n/translations'
import '../../styles/admin/ScheduleManagement.css'

const getToday = () => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

const addDays = (dateString, days) => {
    const date = new Date(`${dateString}T00:00:00`)
    date.setDate(date.getDate() + days)

    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

const STATUS_TRANSITIONS = {
    PLANNED: ['READY', 'DELAYED', 'DISRUPTED', 'CANCELLED'],
    READY: ['IN_PROGRESS', 'DELAYED', 'DISRUPTED', 'CANCELLED'],
    DELAYED: ['READY', 'DISRUPTED', 'CANCELLED'],
    DISRUPTED: ['READY', 'CANCELLED'],
    IN_PROGRESS: ['COMPLETED', 'DELAYED', 'DISRUPTED'],
    COMPLETED: [],
    CANCELLED: [],
}

const EVENT_TYPES = [
    'VEHICLE_BREAKDOWN',
    'DRIVER_DELAY',
    'VEHICLE_DEPARTURE_DELAY',
    'OFFICE_DELAY',
    'VEHICLE_REPLACED',
    'DRIVER_REPLACED',
    'OTHER',
]

function ScheduleManagement() {
    const { language } = useLanguage()
    const t = translations[language] || translations.en

    // WEEKLY SCHEDULE STATE
    const [schedules, setSchedules] = useState([])
    const [routes, setRoutes] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [editingSchedule, setEditingSchedule] = useState(null)
    const [searchTerm, setSearchTerm] = useState('')

    const initialForm = {
        routeId: '',
        weekday: 'MONDAY',
        startTime: '07:00',
        effectiveFrom: getToday(),
    }

    const [form, setForm] = useState(initialForm)

    // PAGE AND MESSAGE STATE
    const [activeTab, setActiveTab] = useState('weekly')
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // DAILY ROUTE STATE
    const [selectedDate, setSelectedDate] = useState(getToday())
    const [dailyRuns, setDailyRuns] = useState([])
    const [dailyLoading, setDailyLoading] = useState(false)
    const [generating, setGenerating] = useState(false)

    // DRIVER AND VEHICLE LOOKUP DATA
    const [drivers, setDrivers] = useState([])
    const [users, setUsers] = useState([])
    const [vehicles, setVehicles] = useState([])

    // SELECTED DAILY RUN MANAGEMENT
    const [selectedRun, setSelectedRun] = useState(null)
    const [runSaving, setRunSaving] = useState(false)

    const [assignmentForm, setAssignmentForm] = useState({
        driverId: '',
        vehicleId: '',
        description: '',
    })

    const [timesForm, setTimesForm] = useState({
        actualDepartureTime: '',
        actualStartTime: '',
        actualEndTime: '',
    })

    const [nextStatus, setNextStatus] = useState('')

    // OPERATIONAL EVENTS
    const [events, setEvents] = useState([])
    const [eventLoading, setEventLoading] = useState(false)
    const [eventSaving, setEventSaving] = useState(false)

    const [eventForm, setEventForm] = useState({
        eventType: 'OTHER',
        description: '',
    })

    const weekdays = [
        { value: 'MONDAY', label: t.monday || 'Monday' },
        { value: 'TUESDAY', label: t.tuesday || 'Tuesday' },
        { value: 'WEDNESDAY', label: t.wednesday || 'Wednesday' },
        { value: 'THURSDAY', label: t.thursday || 'Thursday' },
        { value: 'FRIDAY', label: t.friday || 'Friday' },
        { value: 'SATURDAY', label: t.saturday || 'Saturday' },
        { value: 'SUNDAY', label: t.sunday || 'Sunday' },
    ]

    const getErrorMessage = (err, fallback) => {
        return (
            err.response?.data?.error ||
            err.response?.data?.message ||
            fallback
        )
    }

    const clearMessages = () => {
        setError('')
        setSuccess('')
    }

    // --------------------------------------------------
    // WEEKLY SCHEDULE MANAGEMENT
    // --------------------------------------------------

    const loadData = async () => {
        try {
            const [scheduleResponse, routeResponse] = await Promise.all([
                api.get('/schedules'),
                api.get('/routes'),
            ])

            setSchedules(scheduleResponse.data)
            setRoutes(routeResponse.data)
            setError('')
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.unableToLoadSchedules || 'Unable to load schedules.'
                )
            )
        } finally {
            setLoading(false)
        }
    }

    const resetForm = () => {
        setForm({
            ...initialForm,
            effectiveFrom: getToday(),
        })
        setEditingSchedule(null)
        setError('')
    }

    const handleChange = (event) => {
        const { name, value } = event.target

        setForm(previous => ({
            ...previous,
            [name]: value,
        }))
    }

    const handleEdit = (schedule) => {
        if (!schedule.active || schedule.effectiveTo) {
            setError(
                'Only the active, current schedule version can be rescheduled.'
            )
            return
        }

        const tomorrow = addDays(getToday(), 1)
        const afterOriginalStart = addDays(schedule.effectiveFrom, 1)

        const minimumDate =
            afterOriginalStart > tomorrow
                ? afterOriginalStart
                : tomorrow

        setEditingSchedule(schedule)

        setForm({
            routeId: String(schedule.routeId),
            weekday: schedule.weekday,
            startTime: schedule.startTime?.slice(0, 5) || '07:00',
            effectiveFrom: minimumDate,
        })

        clearMessages()

        window.scrollTo({
            top: 0,
            behavior: 'smooth',
        })
    }

    const handleSubmit = async (event) => {
        event.preventDefault()

        try {
            setSaving(true)
            clearMessages()

            if (!form.effectiveFrom) {
                setError('Please select an effective date.')
                return
            }

            if (editingSchedule && form.effectiveFrom <= getToday()) {
                setError('The rescheduled version must start from a future date.')
                return
            }

            if (
                editingSchedule &&
                form.effectiveFrom <= editingSchedule.effectiveFrom
            ) {
                setError(
                    'The new effective date must be after the original schedule start date.'
                )
                return
            }

            const payload = {
                routeId: Number(form.routeId),
                weekday: form.weekday,
                startTime: form.startTime,
                effectiveFrom: form.effectiveFrom,
            }

            if (editingSchedule) {
                await api.put(
                    `/schedules/${editingSchedule.scheduleId}`,
                    payload
                )

                setSuccess(
                    'Schedule rescheduled successfully. The previous version has been preserved.'
                )
            } else {
                await api.post('/schedules', payload)

                setSuccess(
                    t.scheduleCreated || 'Schedule created successfully.'
                )
            }

            setForm({
                ...initialForm,
                effectiveFrom: getToday(),
            })

            setEditingSchedule(null)

            await loadData()
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.unableToSaveSchedule || 'Unable to save schedule.'
                )
            )
        } finally {
            setSaving(false)
        }
    }

    const handleStatusChange = async (schedule) => {
        const newStatus = !schedule.active

        const confirmed = window.confirm(
            newStatus
                ? (t.confirmActivateSchedule || 'Activate this schedule?')
                : (t.confirmDeactivateSchedule || 'Deactivate this schedule?')
        )

        if (!confirmed) return

        try {
            clearMessages()

            await api.patch(
                `/schedules/${schedule.scheduleId}/status`,
                null,
                {
                    params: {
                        isActive: newStatus,
                    },
                }
            )

            setSuccess(
                t.scheduleStatusUpdated ||
                'Schedule status updated successfully.'
            )

            await loadData()
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.unableToUpdateScheduleStatus ||
                    'Unable to update schedule status.'
                )
            )
        }
    }

    const getRouteName = (routeId) => {
        const route = routes.find(
            item => Number(item.routeId) === Number(routeId)
        )

        return route?.routeName || `Route ${routeId}`
    }

    const getWeekdayName = (weekday) => {
        return (
            weekdays.find(day => day.value === weekday)?.label ||
            weekday
        )
    }

    const formatDate = (date) => {
        if (!date) return '—'

        const [year, month, day] = date.slice(0, 10).split('-')
        return `${day}-${month}-${year}`
    }

    const getScheduleVersionStatus = (schedule) => {
        const today = getToday()

        if (!schedule.active) {
            return {
                label: 'Inactive',
                className: 'inactive',
            }
        }

        if (schedule.effectiveTo && schedule.effectiveTo < today) {
            return {
                label: 'Expired',
                className: 'inactive',
            }
        }

        if (schedule.effectiveFrom > today) {
            return {
                label: 'Upcoming',
                className: 'upcoming',
            }
        }

        return {
            label: 'Current',
            className: 'active',
        }
    }

    const filteredSchedules = schedules.filter(schedule => {
        const routeName = getRouteName(schedule.routeId).toLowerCase()
        const search = searchTerm.toLowerCase()

        return (
            routeName.includes(search) ||
            schedule.weekday?.toLowerCase().includes(search) ||
            String(schedule.scheduleId).includes(search)
        )
    })

    const currentCount = schedules.filter(schedule => {
        const status = getScheduleVersionStatus(schedule)
        return status.className === 'active'
    }).length

    const upcomingCount = schedules.filter(schedule => {
        const status = getScheduleVersionStatus(schedule)
        return status.className === 'upcoming'
    }).length

    const inactiveCount = schedules.filter(schedule => {
        const status = getScheduleVersionStatus(schedule)
        return status.className === 'inactive'
    }).length

    const getMinimumEffectiveDate = () => {
        if (!editingSchedule) {
            return getToday()
        }

        const tomorrow = addDays(getToday(), 1)
        const afterOriginalStart = addDays(editingSchedule.effectiveFrom, 1)

        return afterOriginalStart > tomorrow
            ? afterOriginalStart
            : tomorrow
    }

    // --------------------------------------------------
    // DAILY ROUTE LOOKUP DATA
    // --------------------------------------------------

    const getDriverName = (driverId) => {
        const driver = drivers.find(
            item => Number(item.driverId) === Number(driverId)
        )

        if (!driver) {
            return t.unknownDriver || 'Unknown Driver'
        }

        const user = users.find(
            item => Number(item.userId) === Number(driver.userId)
        )

        return user?.fullName || t.unknownDriver || 'Unknown Driver'
    }

    const getVehicleName = (vehicleId) => {
        const vehicle = vehicles.find(
            item => Number(item.vehicleId) === Number(vehicleId)
        )

        return (
            vehicle?.registrationNumber ||
            `${t.vehicle || 'Vehicle'} ${vehicleId}`
        )
    }

    const getRunRouteName = (run) => {
        const schedule = schedules.find(
            item => Number(item.scheduleId) === Number(run.scheduleId)
        )

        return schedule
            ? getRouteName(schedule.routeId)
            : `${t.schedule || 'Schedule'} ${run.scheduleId}`
    }

    // --------------------------------------------------
    // DAILY ROUTE MANAGEMENT
    // --------------------------------------------------

    const loadDailyRuns = async (date = selectedDate) => {
        try {
            setDailyLoading(true)

            const response = await api.get(
                `/service-runs/date/${date}`
            )

            setDailyRuns(response.data || [])
            setError('')
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.unableToLoadDailyRuns || 'Unable to load daily routes.'
                )
            )

            setDailyRuns([])
        } finally {
            setDailyLoading(false)
        }
    }

    const handleGenerateDailyRuns = async () => {
        if (!selectedDate) {
            setError(t.selectDateRequired || 'Please select a date.')
            return
        }

        const confirmed = window.confirm(
            t.confirmGenerateDailyRuns ||
            'Generate daily routes from active weekly schedules for this date?'
        )

        if (!confirmed) return

        try {
            setGenerating(true)
            clearMessages()

            await api.post('/service-runs/generate', null, {
                params: {
                    serviceDate: selectedDate,
                },
            })

            setSuccess(
                t.dailyRunsGenerated ||
                'Daily routes generated successfully.'
            )

            await loadDailyRuns(selectedDate)
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.unableToGenerateDailyRuns ||
                    'Unable to generate daily routes.'
                )
            )
        } finally {
            setGenerating(false)
        }
    }

    const handleSelectRun = async (run) => {
        setSelectedRun(run)

        setAssignmentForm({
            driverId: run.driverId ? String(run.driverId) : '',
            vehicleId: run.vehicleId ? String(run.vehicleId) : '',
            description: '',
        })

        setTimesForm({
            actualDepartureTime: run.actualDepartureTime?.slice(0, 5) || '',
            actualStartTime: run.actualStartTime?.slice(0, 5) || '',
            actualEndTime: run.actualEndTime?.slice(0, 5) || '',
        })

        setNextStatus('')

        setEventForm({
            eventType: 'OTHER',
            description: '',
        })

        setEvents([])
        setEventLoading(true)

        try {
            const response = await api.get(
                `/service-runs/${run.serviceRunId}/events`
            )

            setEvents(response.data || [])
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.unableToLoadEvents || 'Unable to load operational events.'
                )
            )
        } finally {
            setEventLoading(false)
        }
    }

    const handleUpdateAssignment = async (event) => {
        event.preventDefault()

        if (!assignmentForm.driverId || !assignmentForm.vehicleId) {
            setError(
                t.assignmentFieldsRequired ||
                'Please select both a driver and a vehicle.'
            )
            return
        }

        try {
            setRunSaving(true)
            clearMessages()

            await api.patch(
                `/service-runs/${selectedRun.serviceRunId}/assignment`,
                {
                    driverId: Number(assignmentForm.driverId),
                    vehicleId: Number(assignmentForm.vehicleId),
                    description: assignmentForm.description.trim() ||
                        'Admin assignment update',
                }
            )

            setSuccess(
                t.assignmentUpdated ||
                'Driver and vehicle assignment updated successfully.'
            )

            await loadDailyRuns(selectedDate)

            const refreshed = await api.get(
                `/service-runs/${selectedRun.serviceRunId}`
            )

            setSelectedRun(refreshed.data)

            setAssignmentForm(previous => ({
                ...previous,
                driverId: String(refreshed.data.driverId || ''),
                vehicleId: String(refreshed.data.vehicleId || ''),
            }))
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.assignmentUpdateError ||
                    'Unable to update the assignment.'
                )
            )
        } finally {
            setRunSaving(false)
        }
    }

    const handleUpdateTimes = async (event) => {
        event.preventDefault()

        try {
            setRunSaving(true)
            clearMessages()

            await api.patch(
                `/service-runs/${selectedRun.serviceRunId}/times`,
                {
                    actualDepartureTime:
                        timesForm.actualDepartureTime || null,

                    actualStartTime:
                        timesForm.actualStartTime || null,

                    actualEndTime:
                        timesForm.actualEndTime || null,
                }
            )

            setSuccess(
                t.runTimesUpdated ||
                'Daily route times updated successfully.'
            )

            await loadDailyRuns(selectedDate)

            const refreshed = await api.get(
                `/service-runs/${selectedRun.serviceRunId}`
            )

            setSelectedRun(refreshed.data)
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.runTimesUpdateError ||
                    'Unable to update daily route times.'
                )
            )
        } finally {
            setRunSaving(false)
        }
    }

    const handleUpdateRunStatus = async () => {
        if (!nextStatus) return

        try {
            setRunSaving(true)
            clearMessages()

            await api.patch(
                `/service-runs/${selectedRun.serviceRunId}/status`,
                null,
                {
                    params: {
                        runStatus: nextStatus,
                    },
                }
            )

            setSuccess(
                t.runStatusUpdated ||
                'Daily route status updated successfully.'
            )

            setNextStatus('')

            await loadDailyRuns(selectedDate)

            const refreshed = await api.get(
                `/service-runs/${selectedRun.serviceRunId}`
            )

            setSelectedRun(refreshed.data)
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.runStatusUpdateError ||
                    'Unable to update daily route status.'
                )
            )
        } finally {
            setRunSaving(false)
        }
    }

    const handleAddEvent = async (event) => {
        event.preventDefault()

        if (!eventForm.description.trim()) {
            setError(
                t.eventDescriptionRequired ||
                'Please enter an event description.'
            )
            return
        }

        try {
            setEventSaving(true)
            clearMessages()

            await api.post(
                `/service-runs/${selectedRun.serviceRunId}/events`,
                {
                    eventType: eventForm.eventType,
                    description: eventForm.description.trim(),
                }
            )

            setSuccess(
                t.eventAdded ||
                'Operational event recorded successfully.'
            )

            setEventForm({
                eventType: 'OTHER',
                description: '',
            })

            const response = await api.get(
                `/service-runs/${selectedRun.serviceRunId}/events`
            )

            setEvents(response.data || [])

            await loadDailyRuns(selectedDate)

            const refreshed = await api.get(
                `/service-runs/${selectedRun.serviceRunId}`
            )

            setSelectedRun(refreshed.data)
        } catch (err) {
            setError(
                getErrorMessage(
                    err,
                    t.eventAddError ||
                    'Unable to record operational event.'
                )
            )
        } finally {
            setEventSaving(false)
        }
    }

    const getStatusLabel = (status) => {
        const labels = {
            PLANNED: t.statusPlanned || 'Planned',
            READY: t.statusReady || 'Ready',
            DELAYED: t.statusDelayed || 'Delayed',
            IN_PROGRESS: t.statusInProgress || 'In Progress',
            COMPLETED: t.statusCompleted || 'Completed',
            DISRUPTED: t.statusDisrupted || 'Disrupted',
            CANCELLED: t.statusCancelled || 'Cancelled',
        }

        return labels[status] || status
    }

    const getStatusClass = (status) => {
        return `run-status run-status-${String(status || '').toLowerCase()}`
    }

    const formatTime = (time) => {
        return time ? time.slice(0, 5) : '—'
    }

    // --------------------------------------------------
    // INITIAL DATA LOADING
    // --------------------------------------------------

    useEffect(() => {
        let ignore = false

        async function fetchInitialData() {
            try {
                const [
                    scheduleResponse,
                    routeResponse,
                    driverResponse,
                    userResponse,
                    vehicleResponse,
                ] = await Promise.all([
                    api.get('/schedules'),
                    api.get('/routes'),
                    api.get('/drivers'),
                    api.get('/users'),
                    api.get('/vehicles'),
                ])

                if (ignore) return

                setSchedules(scheduleResponse.data)
                setRoutes(routeResponse.data)
                setDrivers(driverResponse.data)
                setUsers(userResponse.data)
                setVehicles(vehicleResponse.data)
            } catch (err) {
                if (ignore) return

                setError(
                    getErrorMessage(
                        err,
                        t.unableToLoadSchedules ||
                        'Unable to load schedule information.'
                    )
                )
            } finally {
                if (!ignore) {
                    setLoading(false)
                }
            }
        }

        fetchInitialData()

        return () => {
            ignore = true
        }
    }, [t.unableToLoadSchedules])

    // --------------------------------------------------
    // DAILY ROUTE DATE/TAB REFRESH
    // --------------------------------------------------

    useEffect(() => {
        if (activeTab !== 'daily' || !selectedDate) return

        let ignore = false

        const fetchDailyRuns = async () => {
            try {
                const response = await api.get(
                    `/service-runs/date/${selectedDate}`
                )

                if (ignore) return

                setDailyRuns(response.data || [])
                setError('')
            } catch (err) {
                if (ignore) return

                setError(
                    getErrorMessage(
                        err,
                        t.unableToLoadDailyRuns || 'Unable to load daily routes.'
                    )
                )

                setDailyRuns([])
            }
        }

        fetchDailyRuns()

        return () => {
            ignore = true
        }
    }, [activeTab, selectedDate, t.unableToLoadDailyRuns])

    // --------------------------------------------------
    // RENDER
    // --------------------------------------------------

    return (
        <div className="schedule-page">

            <div className="schedule-header">
                <div>
                    <span className="schedule-eyebrow">
                        {t.weeklyPlanning || 'WEEKLY PLANNING'}
                    </span>

                    <h2>
                        {t.scheduleManagementTitle || 'Schedule Management'}
                    </h2>

                    <p>
                        {t.scheduleManagementDescription ||
                            'Create and manage recurring municipal collection schedules.'}
                    </p>
                </div>
            </div>

            {error && (
                <div className="schedule-alert schedule-alert-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="schedule-alert schedule-alert-success">
                    {success}
                </div>
            )}

            <div className="schedule-tabs">
                <button
                    type="button"
                    className={activeTab === 'weekly' ? 'active' : ''}
                    onClick={() => {
                        setActiveTab('weekly')
                        clearMessages()
                    }}
                >
                    {t.weeklySchedules || 'Weekly Schedules'}
                </button>

                <button
                    type="button"
                    className={activeTab === 'daily' ? 'active' : ''}
                    onClick={() => {
                        setActiveTab('daily')
                        clearMessages()
                    }}
                >
                    {t.dailyRouteManagement || 'Daily Route Management'}
                </button>
            </div>

            {/* WEEKLY SCHEDULE TAB */}
            {activeTab === 'weekly' && (
                <>
                    <div className="schedule-stat-grid">
                        <div className="schedule-stat-card">
                            <span>{t.totalSchedules || 'Total Versions'}</span>
                            <strong>{schedules.length}</strong>
                        </div>

                        <div className="schedule-stat-card">
                            <span>Current Schedules</span>
                            <strong>{currentCount}</strong>
                        </div>

                        <div className="schedule-stat-card">
                            <span>Upcoming Schedules</span>
                            <strong>{upcomingCount}</strong>
                        </div>

                        <div className="schedule-stat-card">
                            <span>Expired / Inactive</span>
                            <strong>{inactiveCount}</strong>
                        </div>
                    </div>

                    <section className="schedule-form-card">
                        <h4>
                            {editingSchedule
                                ? 'Reschedule Weekly Collection'
                                : (t.createSchedule || 'Create Weekly Schedule')}
                        </h4>

                        {editingSchedule && (
                            <div className="schedule-alert schedule-alert-success">
                                You are creating a new version of this schedule.
                                The previous version will remain in the schedule history.
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div className="row g-3">
                                <div className="col-md-3">
                                    <label htmlFor="scheduleRoute">
                                        {t.selectRoute || 'Select Route'}
                                    </label>

                                    <select
                                        id="scheduleRoute"
                                        className="form-select"
                                        name="routeId"
                                        value={form.routeId}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">
                                            {t.chooseRoute || 'Choose a route'}
                                        </option>

                                        {routes.map(route => (
                                            <option
                                                key={route.routeId}
                                                value={route.routeId}
                                            >
                                                {route.routeName} (#{route.routeId})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-md-3">
                                    <label htmlFor="scheduleWeekday">
                                        {t.selectWeekday || 'Select Weekday'}
                                    </label>

                                    <select
                                        id="scheduleWeekday"
                                        className="form-select"
                                        name="weekday"
                                        value={form.weekday}
                                        onChange={handleChange}
                                        required
                                    >
                                        {weekdays.map(day => (
                                            <option
                                                key={day.value}
                                                value={day.value}
                                            >
                                                {day.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-md-3">
                                    <label htmlFor="scheduleStartTime">
                                        {t.collectionStartTime || 'Collection Start Time'}
                                    </label>

                                    <input
                                        id="scheduleStartTime"
                                        type="time"
                                        className="form-control"
                                        name="startTime"
                                        value={form.startTime}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-3">
                                    <label htmlFor="scheduleEffectiveFrom">
                                        Effective From
                                    </label>

                                    <input
                                        id="scheduleEffectiveFrom"
                                        type="date"
                                        className="form-control"
                                        name="effectiveFrom"
                                        value={form.effectiveFrom}
                                        min={getMinimumEffectiveDate()}
                                        onChange={handleChange}
                                        required
                                    />

                                    <small className="text-muted">
                                        {editingSchedule
                                            ? 'The new recurring schedule starts on this date.'
                                            : 'The schedule becomes effective from this date.'}
                                    </small>
                                </div>
                            </div>

                            <div className="schedule-actions">
                                <button
                                    type="submit"
                                    className="btn btn-success"
                                    disabled={saving || routes.length === 0}
                                >
                                    {saving
                                        ? (t.saving || 'Saving...')
                                        : editingSchedule
                                            ? 'Reschedule'
                                            : (t.createSchedule || 'Create Schedule')}
                                </button>

                                {editingSchedule && (
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        onClick={resetForm}
                                    >
                                        {t.cancel || 'Cancel'}
                                    </button>
                                )}
                            </div>
                        </form>
                    </section>

                    <section className="schedule-table-card">
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">
                            <div>
                                <h4>
                                    {t.weeklySchedules || 'Weekly Schedules'}
                                </h4>

                                <p>
                                    Schedule versions are preserved so previous
                                    collection arrangements remain available.
                                </p>
                            </div>

                            <input
                                type="search"
                                className="form-control schedule-search"
                                placeholder={t.searchSchedules || 'Search schedules...'}
                                value={searchTerm}
                                onChange={event => setSearchTerm(event.target.value)}
                            />
                        </div>

                        {loading ? (
                            <p className="schedule-empty">
                                {t.loadingSchedules || 'Loading schedules...'}
                            </p>
                        ) : (
                            <div className="table-responsive">
                                <table className="table schedule-table">
                                    <thead>
                                        <tr>
                                            <th>{t.id || 'ID'}</th>
                                            <th>{t.route || 'Route'}</th>
                                            <th>{t.weekday || 'Weekday'}</th>
                                            <th>{t.startTime || 'Start Time'}</th>
                                            <th>Effective From</th>
                                            <th>Effective To</th>
                                            <th>{t.status || 'Status'}</th>
                                            <th>{t.actions || 'Actions'}</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {filteredSchedules.map(schedule => {
                                            const versionStatus =
                                                getScheduleVersionStatus(schedule)

                                            const canEdit =
                                                schedule.active &&
                                                !schedule.effectiveTo

                                            return (
                                                <tr key={schedule.scheduleId}>
                                                    <td>#{schedule.scheduleId}</td>

                                                    <td>
                                                        <strong>
                                                            {getRouteName(schedule.routeId)}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {getWeekdayName(schedule.weekday)}
                                                    </td>

                                                    <td>
                                                        {formatTime(schedule.startTime)}
                                                    </td>

                                                    <td>
                                                        {formatDate(schedule.effectiveFrom)}
                                                    </td>

                                                    <td>
                                                        {formatDate(schedule.effectiveTo)}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`schedule-status ${versionStatus.className}`}
                                                        >
                                                            {versionStatus.label}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <div className="d-flex gap-2 flex-wrap">
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-primary"
                                                                onClick={() => handleEdit(schedule)}
                                                                disabled={!canEdit}
                                                                title={
                                                                    canEdit
                                                                        ? 'Reschedule this weekly schedule'
                                                                        : 'Only the current schedule version can be rescheduled'
                                                                }
                                                            >
                                                                {t.edit || 'Edit'}
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className={`btn btn-sm ${
                                                                    schedule.active
                                                                        ? 'btn-outline-danger'
                                                                        : 'btn-outline-success'
                                                                }`}
                                                                onClick={() => handleStatusChange(schedule)}
                                                            >
                                                                {schedule.active
                                                                    ? (t.deactivate || 'Deactivate')
                                                                    : (t.activate || 'Activate')}
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )
                                        })}

                                        {filteredSchedules.length === 0 && (
                                            <tr>
                                                <td colSpan="8">
                                                    <p className="schedule-empty">
                                                        {t.noSchedulesFound || 'No schedules found.'}
                                                    </p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}

            {/* DAILY ROUTE TAB */}
            {activeTab === 'daily' && (
                <>
                    <section className="schedule-form-card">
                        <div className="daily-route-heading">
                            <div>
                                <h4>
                                    {t.dailyRouteManagement || 'Daily Route Management'}
                                </h4>

                                <p>
                                    {t.dailyRouteDescription ||
                                        'Generate and manage collection runs for a selected date.'}
                                </p>
                            </div>
                        </div>

                        <div className="row g-3 align-items-end">
                            <div className="col-md-4">
                                <label htmlFor="dailyRouteDate">
                                    {t.serviceDate || 'Service Date'}
                                </label>

                                <input
                                    id="dailyRouteDate"
                                    type="date"
                                    className="form-control"
                                    value={selectedDate}
                                    onChange={event => {
                                        setSelectedDate(event.target.value)
                                        setSelectedRun(null)
                                        clearMessages()
                                    }}
                                />
                            </div>

                            <div className="col-md-4">
                                <button
                                    type="button"
                                    className="btn btn-success daily-generate-button"
                                    onClick={handleGenerateDailyRuns}
                                    disabled={generating || !selectedDate}
                                >
                                    {generating
                                        ? (t.generatingDailyRuns || 'Generating...')
                                        : (t.generateDailyRuns || 'Generate Daily Routes')}
                                </button>
                            </div>

                            <div className="col-md-4">
                                <button
                                    type="button"
                                    className="btn btn-outline-light daily-refresh-button"
                                    onClick={() => loadDailyRuns(selectedDate)}
                                    disabled={dailyLoading}
                                >
                                    {dailyLoading
                                        ? (t.loading || 'Loading...')
                                        : (t.refreshDailyRuns || 'Refresh')}
                                </button>
                            </div>
                        </div>

                        <p className="daily-route-note">
                            {t.dailyGenerationNote ||
                                'Daily routes are generated from active weekly schedules for the selected weekday. Existing runs are not duplicated.'}
                        </p>
                    </section>

                    <section className="schedule-table-card">
                        <div>
                            <h4>{t.dailyRoutesForDate || 'Daily Routes'}</h4>

                            <p>
                                {t.dailyRoutesTableDescription ||
                                    'View the generated collection runs and manage their assignments and progress.'}
                            </p>
                        </div>

                        {dailyLoading ? (
                            <p className="schedule-empty">
                                {t.loadingDailyRuns || 'Loading daily routes...'}
                            </p>
                        ) : (
                            <div className="table-responsive">
                                <table className="table schedule-table daily-runs-table">
                                    <thead>
                                        <tr>
                                            <th>{t.id || 'ID'}</th>
                                            <th>{t.route || 'Route'}</th>
                                            <th>{t.driver || 'Driver'}</th>
                                            <th>{t.vehicle || 'Vehicle'}</th>
                                            <th>{t.plannedStartTime || 'Planned Start'}</th>
                                            <th>{t.actualStartTime || 'Actual Start'}</th>
                                            <th>{t.status || 'Status'}</th>
                                            <th>{t.actions || 'Actions'}</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {dailyRuns.map(run => (
                                            <tr key={run.serviceRunId}>
                                                <td>#{run.serviceRunId}</td>

                                                <td>
                                                    <strong>{getRunRouteName(run)}</strong>
                                                </td>

                                                <td>{getDriverName(run.driverId)}</td>

                                                <td>{getVehicleName(run.vehicleId)}</td>

                                                <td>{formatTime(run.plannedStartTime)}</td>

                                                <td>{formatTime(run.actualStartTime)}</td>

                                                <td>
                                                    <span className={getStatusClass(run.runStatus)}>
                                                        {getStatusLabel(run.runStatus)}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-primary"
                                                        onClick={() => handleSelectRun(run)}
                                                    >
                                                        {t.manageRun || 'Manage'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}

                                        {dailyRuns.length === 0 && (
                                            <tr>
                                                <td colSpan="8">
                                                    <p className="schedule-empty">
                                                        {t.noDailyRuns ||
                                                            'No daily routes found for this date. Generate routes from active weekly schedules.'}
                                                    </p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {/* SELECTED RUN DETAILS */}
                    {selectedRun && (
                        <section className="schedule-form-card daily-run-details">
                            <div className="daily-run-details-header">
                                <div>
                                    <span className="schedule-eyebrow">
                                        {t.dailyRunDetails || 'DAILY RUN DETAILS'}
                                    </span>

                                    <h4>
                                        {getRunRouteName(selectedRun)} — #{selectedRun.serviceRunId}
                                    </h4>

                                    <p>
                                        {t.serviceDate || 'Service Date'}: {selectedRun.serviceDate}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="btn btn-outline-light"
                                    onClick={() => setSelectedRun(null)}
                                >
                                    {t.close || 'Close'}
                                </button>
                            </div>

                            {/* STATUS */}
                            <div className="daily-detail-section">
                                <h5>{t.updateRunStatus || 'Update Run Status'}</h5>

                                <div className="row g-3 align-items-end">
                                    <div className="col-md-5">
                                        <label htmlFor="runStatus">
                                            {t.currentStatus || 'Current Status'}
                                        </label>

                                        <input
                                            id="runStatus"
                                            className="form-control"
                                            value={getStatusLabel(selectedRun.runStatus)}
                                            readOnly
                                        />
                                    </div>

                                    <div className="col-md-5">
                                        <label htmlFor="nextRunStatus">
                                            {t.newStatus || 'New Status'}
                                        </label>

                                        <select
                                            id="nextRunStatus"
                                            className="form-select"
                                            value={nextStatus}
                                            onChange={event => setNextStatus(event.target.value)}
                                        >
                                            <option value="">
                                                {t.selectNewStatus || 'Select new status'}
                                            </option>

                                            {(STATUS_TRANSITIONS[selectedRun.runStatus] || []).map(status => (
                                                <option key={status} value={status}>
                                                    {getStatusLabel(status)}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="col-md-2">
                                        <button
                                            type="button"
                                            className="btn btn-success w-100"
                                            onClick={handleUpdateRunStatus}
                                            disabled={!nextStatus || runSaving}
                                        >
                                            {t.update || 'Update'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* DRIVER AND VEHICLE ASSIGNMENT */}
                            <div className="daily-detail-section">
                                <h5>{t.updateAssignment || 'Update Driver and Vehicle Assignment'}</h5>

                                <form onSubmit={handleUpdateAssignment}>
                                    <div className="row g-3">
                                        <div className="col-md-5">
                                            <label htmlFor="dailyDriver">
                                                {t.driver || 'Driver'}
                                            </label>

                                            <select
                                                id="dailyDriver"
                                                className="form-select"
                                                value={assignmentForm.driverId}
                                                onChange={event =>
                                                    setAssignmentForm(previous => ({
                                                        ...previous,
                                                        driverId: event.target.value,
                                                    }))
                                                }
                                                required
                                            >
                                                <option value="">
                                                    {t.chooseDriver || 'Choose a driver'}
                                                </option>

                                                {drivers
                                                    .filter(driver =>
                                                        driver.employmentStatus === 'ACTIVE' ||
                                                        Number(driver.driverId) === Number(selectedRun.driverId)
                                                    )
                                                    .map(driver => (
                                                        <option
                                                            key={driver.driverId}
                                                            value={driver.driverId}
                                                        >
                                                            {getDriverName(driver.driverId)}
                                                        </option>
                                                    ))}
                                            </select>
                                        </div>

                                        <div className="col-md-5">
                                            <label htmlFor="dailyVehicle">
                                                {t.vehicle || 'Vehicle'}
                                            </label>

                                            <select
                                                id="dailyVehicle"
                                                className="form-select"
                                                value={assignmentForm.vehicleId}
                                                onChange={event =>
                                                    setAssignmentForm(previous => ({
                                                        ...previous,
                                                        vehicleId: event.target.value,
                                                    }))
                                                }
                                                required
                                            >
                                                <option value="">
                                                    {t.chooseVehicle || 'Choose a vehicle'}
                                                </option>

                                                {vehicles
                                                    .filter(vehicle =>
                                                        vehicle.vehicleStatus === 'AVAILABLE' ||
                                                        Number(vehicle.vehicleId) === Number(selectedRun.vehicleId)
                                                    )
                                                    .map(vehicle => (
                                                        <option
                                                            key={vehicle.vehicleId}
                                                            value={vehicle.vehicleId}
                                                        >
                                                            {vehicle.registrationNumber}
                                                        </option>
                                                    ))}
                                            </select>
                                        </div>

                                        <div className="col-md-2 d-flex align-items-end">
                                            <button
                                                type="submit"
                                                className="btn btn-success w-100"
                                                disabled={runSaving}
                                            >
                                                {t.saveAssignment || 'Save'}
                                            </button>
                                        </div>

                                        <div className="col-12">
                                            <label htmlFor="assignmentDescription">
                                                {t.assignmentDescription || 'Reason / Description'}
                                            </label>

                                            <input
                                                id="assignmentDescription"
                                                className="form-control"
                                                value={assignmentForm.description}
                                                onChange={event =>
                                                    setAssignmentForm(previous => ({
                                                        ...previous,
                                                        description: event.target.value,
                                                    }))
                                                }
                                                placeholder={
                                                    t.assignmentDescriptionPlaceholder ||
                                                    'Enter the reason for changing the assignment'
                                                }
                                            />
                                        </div>
                                    </div>
                                </form>
                            </div>

                            {/* ACTUAL TIMES */}
                            <div className="daily-detail-section">
                                <h5>{t.updateRunTimes || 'Update Actual Times'}</h5>

                                <form onSubmit={handleUpdateTimes}>
                                    <div className="row g-3">
                                        <div className="col-md-4">
                                            <label htmlFor="actualDepartureTime">
                                                {t.actualDepartureTime || 'Actual Departure Time'}
                                            </label>

                                            <input
                                                id="actualDepartureTime"
                                                type="time"
                                                className="form-control"
                                                value={timesForm.actualDepartureTime}
                                                onChange={event =>
                                                    setTimesForm(previous => ({
                                                        ...previous,
                                                        actualDepartureTime: event.target.value,
                                                    }))
                                                }
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label htmlFor="actualStartTime">
                                                {t.actualStartTime || 'Actual Start Time'}
                                            </label>

                                            <input
                                                id="actualStartTime"
                                                type="time"
                                                className="form-control"
                                                value={timesForm.actualStartTime}
                                                onChange={event =>
                                                    setTimesForm(previous => ({
                                                        ...previous,
                                                        actualStartTime: event.target.value,
                                                    }))
                                                }
                                            />
                                        </div>

                                        <div className="col-md-4">
                                            <label htmlFor="actualEndTime">
                                                {t.actualEndTime || 'Actual End Time'}
                                            </label>

                                            <input
                                                id="actualEndTime"
                                                type="time"
                                                className="form-control"
                                                value={timesForm.actualEndTime}
                                                onChange={event =>
                                                    setTimesForm(previous => ({
                                                        ...previous,
                                                        actualEndTime: event.target.value,
                                                    }))
                                                }
                                            />
                                        </div>
                                    </div>

                                    <div className="schedule-actions">
                                        <button
                                            type="submit"
                                            className="btn btn-success"
                                            disabled={runSaving}
                                        >
                                            {t.saveRunTimes || 'Save Times'}
                                        </button>
                                    </div>
                                </form>
                            </div>

                            {/* OPERATIONAL EVENTS */}
                            <div className="daily-detail-section">
                                <h5>{t.operationalEvents || 'Operational Events'}</h5>

                                <form onSubmit={handleAddEvent}>
                                    <div className="row g-3">
                                        <div className="col-md-4">
                                            <label htmlFor="eventType">
                                                {t.eventType || 'Event Type'}
                                            </label>

                                            <select
                                                id="eventType"
                                                className="form-select"
                                                value={eventForm.eventType}
                                                onChange={event =>
                                                    setEventForm(previous => ({
                                                        ...previous,
                                                        eventType: event.target.value,
                                                    }))
                                                }
                                            >
                                                {EVENT_TYPES.map(type => (
                                                    <option key={type} value={type}>
                                                        {t[`event_${type}`] || type.replaceAll('_', ' ')}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="col-md-6">
                                            <label htmlFor="eventDescription">
                                                {t.eventDescription || 'Description'}
                                            </label>

                                            <input
                                                id="eventDescription"
                                                className="form-control"
                                                value={eventForm.description}
                                                onChange={event =>
                                                    setEventForm(previous => ({
                                                        ...previous,
                                                        description: event.target.value,
                                                    }))
                                                }
                                                placeholder={
                                                    t.enterEventDescription ||
                                                    'Describe the event'
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="col-md-2 d-flex align-items-end">
                                            <button
                                                type="submit"
                                                className="btn btn-success w-100"
                                                disabled={eventSaving}
                                            >
                                                {eventSaving
                                                    ? (t.saving || 'Saving...')
                                                    : (t.addEvent || 'Add Event')}
                                            </button>
                                        </div>
                                    </div>
                                </form>

                                <div className="daily-events-list">
                                    {eventLoading ? (
                                        <p className="schedule-empty">
                                            {t.loadingEvents || 'Loading events...'}
                                        </p>
                                    ) : events.length === 0 ? (
                                        <p className="schedule-empty">
                                            {t.noEvents || 'No operational events recorded.'}
                                        </p>
                                    ) : (
                                        events.map(event => (
                                            <div
                                                className="daily-event-item"
                                                key={event.eventId}
                                            >
                                                <div>
                                                    <strong>
                                                        {t[`event_${event.eventType}`] ||
                                                            event.eventType?.replaceAll('_', ' ')}
                                                    </strong>

                                                    <p>{event.description}</p>
                                                </div>

                                                <span>
                                                    {event.reportedAt
                                                        ? new Date(event.reportedAt).toLocaleString()
                                                        : ''}
                                                </span>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </section>
                    )}
                </>
            )}
        </div>
    )
}

export default ScheduleManagement
