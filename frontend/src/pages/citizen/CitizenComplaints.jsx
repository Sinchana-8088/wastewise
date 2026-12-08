
import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import '../../styles/citizen/CitizenComplaints.css'

const COMPLAINT_CATEGORIES = [
    { value: 'MISSED_COLLECTION', label: 'Missed Collection' },
    { value: 'OVERFLOWING_BIN', label: 'Overflowing Bin' },
    { value: 'ILLEGAL_DUMPING', label: 'Illegal Dumping' },
    { value: 'VEHICLE_ISSUE', label: 'Vehicle Issue' },
    { value: 'OTHER', label: 'Other' },
]

function formatCategory(category) {
    return COMPLAINT_CATEGORIES.find(item => item.value === category)?.label
        || category?.replaceAll('_', ' ')
        || 'Other'
}

function formatDate(dateString) {
    if (!dateString) return 'Date unavailable'

    const date = new Date(dateString)

    if (Number.isNaN(date.getTime())) return 'Date unavailable'

    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    })
}

function getStatusClass(status) {
    switch (status) {
        case 'SUBMITTED':
            return 'submitted'
        case 'IN_PROGRESS':
            return 'in-progress'
        case 'RESOLVED':
            return 'resolved'
        default:
            return 'submitted'
    }
}

function formatStatus(status) {
    if (!status) return 'Unknown'

    return status.replaceAll('_', ' ')
}

function CitizenComplaints() {

    const [complaints, setComplaints] = useState([])

    const [category, setCategory] = useState('')
    const [description, setDescription] = useState('')

    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    const [error, setError] = useState('')
    const [submitError, setSubmitError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    const fetchComplaints = useCallback(async (isRefresh = false) => {

        try {

            if (isRefresh) {
                setRefreshing(true)
            } else {
                setLoading(true)
            }

            setError('')

            const response = await api.get('/complaints/me')

            const complaintData = Array.isArray(response.data)
                ? response.data
                : []

            const sortedComplaints = [...complaintData].sort((a, b) => {
                return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
            })

            setComplaints(sortedComplaints)

        } catch (err) {

            console.error('Error fetching citizen complaints:', err)

            setError(
                err.response?.data?.message ||
                'Unable to load your complaints. Please try again.'
            )

        } finally {

            setLoading(false)
            setRefreshing(false)

        }

    }, [])

	useEffect(() => {

	    const timer = setTimeout(() => {
	        fetchComplaints()
	    }, 0)

	    return () => clearTimeout(timer)

	}, [fetchComplaints])

    const handleSubmit = async (event) => {

        event.preventDefault()

        setSubmitError('')
        setSuccessMessage('')

        if (!category) {
            setSubmitError('Please select a complaint category.')
            return
        }

        if (!description.trim()) {
            setSubmitError('Please enter your complaint description.')
            return
        }

        if (description.trim().length > 1000) {
            setSubmitError('Description cannot exceed 1000 characters.')
            return
        }

        try {

            setSubmitting(true)

            const response = await api.post('/complaints', {
                category,
                description: description.trim(),
            })

            if (response.data) {
                setComplaints(previous => [
                    response.data,
                    ...previous,
                ])
            } else {
                await fetchComplaints(true)
            }

            setCategory('')
            setDescription('')

            setSuccessMessage(
                'Your complaint has been submitted successfully.'
            )

        } catch (err) {

            console.error('Error submitting complaint:', err)

            setSubmitError(
                err.response?.data?.message ||
                'Unable to submit your complaint. Please try again.'
            )

        } finally {

            setSubmitting(false)

        }

    }

    const submittedCount = complaints.length

    const inProgressCount = complaints.filter(
        complaint => complaint.status === 'IN_PROGRESS'
    ).length

    const resolvedCount = complaints.filter(
        complaint => complaint.status === 'RESOLVED'
    ).length

    return (

        <div className="container-fluid p-0 citizen-complaints-page">

            {/* Page heading */}

            <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">

                <div>

                    <span className="citizen-complaints-eyebrow">
                        CITIZEN PORTAL
                    </span>

                    <h2 className="citizen-complaints-title">
                        My Complaints
                    </h2>

                    <p className="citizen-complaints-subtitle">
                        Report waste collection problems and follow the
                        progress of your complaints.
                    </p>

                </div>

                <button
                    type="button"
                    className="citizen-complaints-refresh"
                    onClick={() => fetchComplaints(true)}
                    disabled={loading || refreshing}
                >
                    <span className={refreshing ? 'citizen-complaints-spin' : ''}>
                        ↻
                    </span>
                    {refreshing ? 'Refreshing...' : 'Refresh'}
                </button>

            </div>

            {/* Complaint summary */}

            <div className="row g-3 mb-4">

                <div className="col-md-4">

                    <div className="citizen-complaint-stat-card">

                        <div className="citizen-complaint-stat-icon">
                            ▤
                        </div>

                        <div>
                            <span>Total Complaints</span>
                            <h3>{submittedCount}</h3>
                        </div>

                    </div>

                </div>

                <div className="col-md-4">

                    <div className="citizen-complaint-stat-card">

                        <div className="citizen-complaint-stat-icon progress-icon">
                            ◷
                        </div>

                        <div>
                            <span>In Progress</span>
                            <h3>{inProgressCount}</h3>
                        </div>

                    </div>

                </div>

                <div className="col-md-4">

                    <div className="citizen-complaint-stat-card">

                        <div className="citizen-complaint-stat-icon resolved-icon">
                            ✓
                        </div>

                        <div>
                            <span>Resolved</span>
                            <h3>{resolvedCount}</h3>
                        </div>

                    </div>

                </div>

            </div>

            {/* Submit complaint form */}

            <div className="citizen-complaints-card p-4 mb-4">

                <div className="citizen-complaints-section-heading mb-4">

                    <div className="citizen-complaints-section-icon">
                        +
                    </div>

                    <div>
                        <h5>Submit a New Complaint</h5>
                        <p>
                            Tell us about a waste collection issue in your area.
                        </p>
                    </div>

                </div>

                <form onSubmit={handleSubmit}>

                    <div className="mb-3">

                        <label
                            htmlFor="complaintCategory"
                            className="citizen-complaint-label"
                        >
                            Complaint Category <span>*</span>
                        </label>

                        <select
                            id="complaintCategory"
                            className="form-select citizen-complaint-input"
                            value={category}
                            onChange={event => setCategory(event.target.value)}
                            required
                            disabled={submitting}
                        >

                            <option value="">
                                Select complaint category
                            </option>

                            {COMPLAINT_CATEGORIES.map(item => (

                                <option
                                    key={item.value}
                                    value={item.value}
                                >
                                    {item.label}
                                </option>

                            ))}

                        </select>

                    </div>

                    <div className="mb-3">

                        <label
                            htmlFor="complaintDescription"
                            className="citizen-complaint-label"
                        >
                            Complaint Description <span>*</span>
                        </label>

                        <textarea
                            id="complaintDescription"
                            className="form-control citizen-complaint-input citizen-complaint-textarea"
                            placeholder="Describe the problem, including its location and any useful details..."
                            rows="5"
                            maxLength="1000"
                            value={description}
                            onChange={event => setDescription(event.target.value)}
                            required
                            disabled={submitting}
                        />

                        <div className="citizen-complaint-character-count">
                            {description.length}/1000 characters
                        </div>

                    </div>

                    {submitError && (

                        <div className="citizen-complaint-error mb-3">
                            {submitError}
                        </div>

                    )}

                    {successMessage && (

                        <div className="citizen-complaint-success mb-3">
                            {successMessage}
                        </div>

                    )}

                    <div className="d-flex justify-content-end">

                        <button
                            type="submit"
                            className="citizen-complaint-submit"
                            disabled={submitting}
                        >
                            {submitting ? 'Submitting...' : 'Submit Complaint'}
                            {!submitting && <span> →</span>}
                        </button>

                    </div>

                </form>

            </div>

            {/* Complaint history */}

            <div className="citizen-complaints-card p-4">

                <div className="citizen-complaints-section-heading mb-4">

                    <div className="citizen-complaints-section-icon history-icon">
                        ◷
                    </div>

                    <div>
                        <h5>Complaint History</h5>
                        <p>
                            View the status and resolution of your submitted complaints.
                        </p>
                    </div>

                </div>

                {loading ? (

                    <div className="citizen-complaints-message">

                        <div className="spinner-border text-success mb-3" />

                        <p>Loading your complaints...</p>

                    </div>

                ) : error ? (

                    <div className="citizen-complaints-message">

                        <p className="text-danger">{error}</p>

                        <button
                            type="button"
                            className="citizen-complaint-submit"
                            onClick={() => fetchComplaints()}
                        >
                            Try Again
                        </button>

                    </div>

                ) : complaints.length === 0 ? (

                    <div className="citizen-complaints-empty">

                        <div className="citizen-complaints-empty-icon">
                            ▤
                        </div>

                        <h5>No Complaints Yet</h5>

                        <p>
                            You have not submitted any complaints.
                            Use the form above to report a waste collection issue.
                        </p>

                    </div>

                ) : (

                    <div className="citizen-complaint-history">

                        {complaints.map(complaint => (

                            <div
                                className="citizen-complaint-history-item"
                                key={complaint.complaintId}
                            >

                                <div className="citizen-complaint-history-top">

                                    <div>

                                        <span className="citizen-complaint-id">
                                            COMPLAINT #{complaint.complaintId}
                                        </span>

                                        <h6>
                                            {formatCategory(complaint.category)}
                                        </h6>

                                    </div>

                                    <span
                                        className={`citizen-complaint-status ${getStatusClass(complaint.status)}`}
                                    >
                                        {formatStatus(complaint.status)}
                                    </span>

                                </div>

                                <p className="citizen-complaint-description">
                                    {complaint.description}
                                </p>

                                <div className="citizen-complaint-date">
                                    <span>Submitted:</span>
                                    {formatDate(complaint.createdAt)}
                                </div>

                                {complaint.updatedAt &&
                                    complaint.updatedAt !== complaint.createdAt && (

                                    <div className="citizen-complaint-date">
                                        <span>Last Updated:</span>
                                        {formatDate(complaint.updatedAt)}
                                    </div>

                                )}

                                {complaint.resolutionRemarks && (

                                    <div className="citizen-complaint-resolution">

                                        <strong>
                                            Resolution Remarks
                                        </strong>

                                        <p>
                                            {complaint.resolutionRemarks}
                                        </p>

                                    </div>

                                )}

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </div>

    )

}

export default CitizenComplaints
