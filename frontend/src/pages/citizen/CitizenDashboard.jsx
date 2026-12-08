
import { useCallback, useEffect, useState } from 'react'

import { useNavigate } from 'react-router-dom'

import { useAuth } from '../../context/useAuth'

import api from '../../services/api'

function CitizenDashboard() {
    const navigate = useNavigate()
    const { user } = useAuth()

    const [profile, setProfile] = useState(null)
    const [complaints, setComplaints] = useState([])
    const [liveLocation, setLiveLocation] = useState(null)

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [trackingMessage, setTrackingMessage] = useState('')

    const fetchDashboard = useCallback(async () => {
        setError('')
        setTrackingMessage('')

        try {
            const profileResult = await api.get('/users/me')
            setProfile(profileResult.data)
        } catch (err) {
            console.error('Citizen profile error:', err)

            setError(
                err.response?.data?.message ||
                'Unable to load your profile. Please try again.'
            )
        }

        try {
            const complaintsResult = await api.get('/complaints/me')

            setComplaints(
                Array.isArray(complaintsResult.data)
                    ? complaintsResult.data
                    : []
            )
        } catch (err) {
            console.error('Citizen complaints error:', err)
            setComplaints([])
        }

        try {
            const trackingResult = await api.get('/tracking/live')

            setLiveLocation(trackingResult.data)
        } catch (err) {
            console.error('Citizen live tracking:', err)

            setLiveLocation(null)

            setTrackingMessage(
                err.response?.status === 404
                    ? 'No live collection vehicle is currently available for your area.'
                    : 'Live tracking is temporarily unavailable.'
            )
        }
    }, [])

    useEffect(() => {
        let isMounted = true

        const loadDashboard = async () => {
            await fetchDashboard()

            if (isMounted) {
                setLoading(false)
            }
        }

        void loadDashboard()

        return () => {
            isMounted = false
        }
    }, [fetchDashboard])

    const pendingComplaints = complaints.filter(
        complaint =>
            complaint.status === 'SUBMITTED' ||
            complaint.status === 'IN_PROGRESS'
    )

    const resolvedComplaints = complaints.filter(
        complaint => complaint.status === 'RESOLVED'
    )

    const formatDateTime = (dateTime) => {
        if (!dateTime) return 'Not available'

        const date = new Date(dateTime)

        if (Number.isNaN(date.getTime())) {
            return 'Not available'
        }

        return date.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })
    }

    if (loading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-success" />

                <p className="text-secondary mt-3">
                    Loading your citizen dashboard...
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
                        CITIZEN OVERVIEW
                    </span>

                    <h2 className="text-white mt-2">
                        Citizen Dashboard
                    </h2>

                    <p className="text-secondary mb-0">
                        Welcome, {profile?.fullName || user?.fullName || 'Citizen'}.
                        Stay informed about waste collection in your area.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-outline-success"
                    onClick={() => navigate('/')}
                >
                    Back to Home
                </button>
            </div>

            {/* Profile error */}

            {error && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <span>{error}</span>

                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => {
                            setLoading(true)
                            void fetchDashboard().finally(() => {
                                setLoading(false)
                            })
                        }}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Summary cards */}

            <div className="row g-3 mb-4">

                <div className="col-md-4">
                    <div className="card border-0 h-100 citizen-dashboard-card">
                        <div className="card-body p-4">
                            <p className="text-secondary mb-2">
                                Your Area ID
                            </p>

                            <h3 className="text-white mb-0">
                                {profile?.areaId ?? 'Not assigned'}
                            </h3>

                            <small className="text-secondary">
                                Registered collection area
                            </small>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card border-0 h-100 citizen-dashboard-card">
                        <div className="card-body p-4">
                            <p className="text-secondary mb-2">
                                Total Complaints
                            </p>

                            <h3 className="text-white mb-0">
                                {complaints.length}
                            </h3>

                            <small className="text-secondary">
                                Complaints submitted by you
                            </small>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card border-0 h-100 citizen-dashboard-card">
                        <div className="card-body p-4">
                            <p className="text-secondary mb-2">
                                Pending Complaints
                            </p>

                            <h3 className="text-warning mb-0">
                                {pendingComplaints.length}
                            </h3>

                            <small className="text-secondary">
                                Submitted or in progress
                            </small>
                        </div>
                    </div>
                </div>

            </div>

            {/* Live collection tracking */}

            <div className="card border-0 citizen-dashboard-card mb-4">
                <div className="card-body p-4">

                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                        <div>
                            <h5 className="text-white mb-1">
                                Live Collection Tracking
                            </h5>

                            <p className="text-secondary small mb-0">
                                Latest collection vehicle location for your area.
                            </p>
                        </div>

                        <span className={`badge ${
                            liveLocation ? 'bg-success' : 'bg-secondary'
                        }`}>
                            {liveLocation ? 'LIVE LOCATION AVAILABLE' : 'NOT LIVE'}
                        </span>
                    </div>

                    {liveLocation ? (
                        <div className="row g-3">

                            <div className="col-md-4">
                                <small className="text-secondary">
                                    Vehicle ID
                                </small>

                                <p className="text-white mb-0">
                                    {liveLocation.vehicleId ?? 'Not available'}
                                </p>
                            </div>

                            <div className="col-md-4">
                                <small className="text-secondary">
                                    Latitude
                                </small>

                                <p className="text-white mb-0">
                                    {liveLocation.latitude ?? 'Not available'}
                                </p>
                            </div>

                            <div className="col-md-4">
                                <small className="text-secondary">
                                    Longitude
                                </small>

                                <p className="text-white mb-0">
                                    {liveLocation.longitude ?? 'Not available'}
                                </p>
                            </div>

                            <div className="col-md-4">
                                <small className="text-secondary">
                                    Speed
                                </small>

                                <p className="text-white mb-0">
                                    {liveLocation.speed != null
                                        ? `${liveLocation.speed} m/s`
                                        : 'Not available'}
                                </p>
                            </div>

                            <div className="col-md-8">
                                <small className="text-secondary">
                                    Last location update
                                </small>

                                <p className="text-white mb-0">
                                    {formatDateTime(liveLocation.recordedAt)}
                                </p>
                            </div>

                        </div>
                    ) : (
                        <p className="text-secondary mb-0">
                            {trackingMessage || 'Live vehicle information is not available right now.'}
                        </p>
                    )}

                    <button
                        type="button"
                        className="btn btn-outline-success mt-3"
                        onClick={() => navigate('/citizen/tracking')}
                    >
                        View Live Tracking
                    </button>
                </div>
            </div>

            {/* Complaint summary */}

            <div className="card border-0 citizen-dashboard-card mb-4">
                <div className="card-body p-4">

                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                        <div>
                            <h5 className="text-white mb-1">
                                My Complaints
                            </h5>

                            <p className="text-secondary small mb-0">
                                Check the status of your submitted complaints.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="btn btn-outline-success btn-sm"
                            onClick={() => navigate('/citizen/complaints')}
                        >
                            View All
                        </button>
                    </div>

                    {complaints.length === 0 ? (
                        <p className="text-secondary mb-0">
                            You have not submitted any complaints yet.
                        </p>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-dark table-hover align-middle mb-0 citizen-dashboard-table">
                                <thead>
                                    <tr>
                                        <th>Complaint ID</th>
                                        <th>Category</th>
                                        <th>Status</th>
                                        <th>Submitted On</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {complaints.slice(0, 5).map(complaint => (
                                        <tr key={complaint.complaintId}>
                                            <td>
                                                #{complaint.complaintId}
                                            </td>

                                            <td>
                                                {complaint.category?.replaceAll('_', ' ')}
                                            </td>

                                            <td>
                                                <span className={`badge ${
                                                    complaint.status === 'RESOLVED'
                                                        ? 'bg-success'
                                                        : complaint.status === 'IN_PROGRESS'
                                                            ? 'bg-primary'
                                                            : 'bg-warning text-dark'
                                                }`}>
                                                    {complaint.status?.replaceAll('_', ' ')}
                                                </span>
                                            </td>

                                            <td>
                                                {formatDateTime(complaint.createdAt)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className="mt-3">
                        <small className="text-secondary">
                            Resolved complaints: {resolvedComplaints.length}
                        </small>
                    </div>
                </div>
            </div>

            {/* Quick information */}

            <div className="row g-3">

                <div className="col-md-6">
                    <div className="card border-0 h-100 citizen-dashboard-card">
                        <div className="card-body p-4">
                            <h5 className="text-white">
                                Collection Schedule
                            </h5>

                            <p className="text-secondary small">
                                Check the collection days and timings assigned to your area.
                            </p>

                            <button
                                type="button"
                                className="btn btn-outline-success btn-sm"
                                onClick={() => navigate('/citizen/schedule')}
                            >
                                View Schedule
                            </button>
                        </div>
                    </div>
                </div>

                <div className="col-md-6">
                    <div className="card border-0 h-100 citizen-dashboard-card">
                        <div className="card-body p-4">
                            <h5 className="text-white">
                                Report a Waste Issue
                            </h5>

                            <p className="text-secondary small">
                                Report missed collections, overflowing bins, and other waste-related issues.
                            </p>

                            <button
                                type="button"
                                className="btn btn-outline-success btn-sm"
                                onClick={() => navigate('/citizen/complaints')}
                            >
                                Submit Complaint
                            </button>
                        </div>
                    </div>
                </div>

            </div>

        </div>
    )
}

export default CitizenDashboard
