import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import '../../styles/citizen/CitizenTracking.css'
import api from '../../services/api'

function formatDateTime(dateTime) {
    if (!dateTime) return 'Not available'

    const date = new Date(dateTime)

    if (Number.isNaN(date.getTime())) return 'Not available'

    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    })
}

function CitizenTracking() {
    const mapContainerRef = useRef(null)
    const mapRef = useRef(null)
    const markerRef = useRef(null)

    const [location, setLocation] = useState(null)
    const [status, setStatus] = useState('loading')
    const [errorMessage, setErrorMessage] = useState('')

    // Initialize the map once.
    useEffect(() => {
        if (!mapContainerRef.current || mapRef.current) return

        const map = L.map(mapContainerRef.current).setView(
            [20.5937, 78.9629],
            5
        )

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19,
        }).addTo(map)

        mapRef.current = map

        markerRef.current = L.marker([20.5937, 78.9629], {
            icon: L.divIcon({
                className: 'vehicle-marker-container',
                html: '<div class="vehicle-marker">🚛</div>',
                iconSize: [42, 42],
                iconAnchor: [21, 21],
            }),
        })

        return () => {
            map.remove()
            mapRef.current = null
            markerRef.current = null
        }
    }, [])

    // Fetch the latest vehicle location.
    useEffect(() => {
        let cancelled = false

        const fetchLocation = async () => {
            try {
                const response = await api.get('/tracking/live')

                if (cancelled) return

                setLocation(response.data)
                setStatus('available')
                setErrorMessage('')
            } catch (error) {
                if (cancelled) return

                setLocation(null)

                if (error.response?.status === 404) {
                    setStatus('unavailable')
                    setErrorMessage(
                        'No live collection vehicle is currently available for your area.'
                    )
                } else {
                    setStatus('error')
                    setErrorMessage(
                        error.response?.data?.message ||
                        'Unable to load live tracking information. Please try again.'
                    )
                }
            }
        }

        const initialTimer = setTimeout(fetchLocation, 0)
        const refreshTimer = setInterval(fetchLocation, 15000)

        return () => {
            cancelled = true
            clearTimeout(initialTimer)
            clearInterval(refreshTimer)
        }
    }, [])

    // Update the map marker whenever new GPS coordinates arrive.
    useEffect(() => {
        if (!location || !mapRef.current || !markerRef.current) return

        const latitude = Number(location.latitude)
        const longitude = Number(location.longitude)

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {
            return
        }

        const coordinates = [latitude, longitude]

        markerRef.current
            .setLatLng(coordinates)
            .addTo(mapRef.current)

        mapRef.current.setView(coordinates, 16)
    }, [location])

    const isAvailable = status === 'available'

    return (
        <div className="citizen-tracking-page">

            <div className="citizen-tracking-header">
                <div>
                    <h2>Live Vehicle Tracking</h2>
                    <p>
                        Track the garbage collection vehicle assigned
                        to your area.
                    </p>
                </div>

                <div className={`tracking-status ${isAvailable ? 'online' : 'offline'}`}>
                    <span className="tracking-status-dot"></span>
                    {status === 'loading'
                        ? 'Checking location'
                        : isAvailable
                            ? 'Live Tracking Active'
                            : 'Tracking Unavailable'}
                </div>
            </div>

            <div className="tracking-information-grid">

                <div className="tracking-info-card">
                    <div className="tracking-info-icon">🚛</div>
                    <div>
                        <span>Vehicle ID</span>
                        <h3>
                            {isAvailable
                                ? `#${location.vehicleId}`
                                : '--'}
                        </h3>
                    </div>
                </div>

                <div className="tracking-info-card">
                    <div className="tracking-info-icon">📍</div>
                    <div>
                        <span>Latitude</span>
                        <h3>
                            {isAvailable
                                ? Number(location.latitude).toFixed(5)
                                : '--'}
                        </h3>
                    </div>
                </div>

                <div className="tracking-info-card">
                    <div className="tracking-info-icon">🧭</div>
                    <div>
                        <span>Longitude</span>
                        <h3>
                            {isAvailable
                                ? Number(location.longitude).toFixed(5)
                                : '--'}
                        </h3>
                    </div>
                </div>

            </div>

            <div className="citizen-tracking-map-card">

                <div className="tracking-map-heading">
                    <div>
                        <h3>Vehicle Location</h3>
                        <p>
                            {isAvailable
                                ? 'Showing the latest GPS position.'
                                : 'The map will show the vehicle when GPS tracking becomes available.'}
                        </p>
                    </div>
                </div>

                <div
                    ref={mapContainerRef}
                    className="citizen-tracking-map"
                ></div>

                {status === 'loading' && (
                    <div className="tracking-message">
                        Loading vehicle location...
                    </div>
                )}

                {status === 'unavailable' && (
                    <div className="tracking-message unavailable-message">
                        <span>📡</span>
                        <h4>Live Location Not Available</h4>
                        <p>{errorMessage}</p>
                        <p>
                            The vehicle location will appear here when
                            the driver starts the collection journey and
                            shares GPS updates.
                        </p>
                    </div>
                )}

                {status === 'error' && (
                    <div className="tracking-message unavailable-message">
                        <span>⚠️</span>
                        <h4>Unable to Load Tracking</h4>
                        <p>{errorMessage}</p>
                    </div>
                )}

            </div>

            <div className="tracking-update-card">
                <div>
                    <span className="tracking-update-label">
                        Last GPS Update
                    </span>
                    <h4>
                        {isAvailable
                            ? formatDateTime(location.recordedAt)
                            : '--'}
                    </h4>
                </div>

                <div className="tracking-refresh-info">
                    <span>↻</span>
                    Automatically refreshes every 15 seconds
                </div>
            </div>

        </div>
    )
}

export default CitizenTracking