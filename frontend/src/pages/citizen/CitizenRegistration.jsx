
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../services/api'
import '../../styles/citizen/CitizenRegistration.css'

function CitizenRegistration() {
    const navigate = useNavigate()

    const [areas, setAreas] = useState([])
    const [loadingAreas, setLoadingAreas] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        areaId: ''
    })

    useEffect(() => {
        const fetchAreas = async () => {
            try {
                const response = await api.get('/areas/active')
                setAreas(response.data)
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    'Unable to load available areas. Please refresh the page.'
                )
            } finally {
                setLoadingAreas(false)
            }
        }

        fetchAreas()
    }, [])

    const handleChange = (event) => {
        const { name, value } = event.target

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }))
    }

    const validateForm = () => {
        if (!formData.fullName.trim()) {
            return 'Please enter your full name.'
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            return 'Please enter a valid email address.'
        }

        if (!/^[0-9]{10,15}$/.test(formData.phone)) {
            return 'Phone number must contain 10 to 15 digits.'
        }

        if (formData.password.length < 8) {
            return 'Password must contain at least 8 characters.'
        }

        if (!/[A-Z]/.test(formData.password) ||
            !/[a-z]/.test(formData.password) ||
            !/[0-9]/.test(formData.password) ||
            !/[^A-Za-z0-9]/.test(formData.password)) {
            return 'Password must contain uppercase, lowercase, number and special character.'
        }

        if (formData.password !== formData.confirmPassword) {
            return 'Passwords do not match.'
        }

        if (!formData.areaId) {
            return 'Please select your area.'
        }

        return ''
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError('')
        setSuccess('')

        const validationError = validateForm()

        if (validationError) {
            setError(validationError)
            return
        }

        setSubmitting(true)

        try {
            const registrationData = {
                fullName: formData.fullName.trim(),
                email: formData.email.trim().toLowerCase(),
                phone: formData.phone.trim(),
                password: formData.password,
                areaId: Number(formData.areaId)
            }

            await api.post('/citizens/register', registrationData)

            setSuccess('Your account has been created successfully.')

            navigate('/login/citizen', {
                replace: true,
                state: {
                    registrationSuccess: true
                }
            })
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Registration failed. Please check your details and try again.'
            )
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="citizen-registration-page">
            <div className="citizen-registration-card">

                <div className="citizen-registration-heading">
                    <h1>WasteWise</h1>
                    <p>Smart Municipal Waste Collection System</p>
                    <h2>Create Citizen Account</h2>
                    <span>Register to access your citizen portal</span>
                </div>

                {error && (
                    <div className="alert alert-danger">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="alert alert-success">
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit}>

                    <div className="mb-3">
                        <label className="form-label">Full Name</label>
                        <input
                            type="text"
                            name="fullName"
                            className="form-control"
                            placeholder="Enter your full name"
                            value={formData.fullName}
                            onChange={handleChange}
                            maxLength={100}
                            autoComplete="name"
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Email Address</label>
                        <input
                            type="email"
                            name="email"
                            className="form-control"
                            placeholder="Enter your email address"
                            value={formData.email}
                            onChange={handleChange}
                            maxLength={150}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Phone Number</label>
                        <input
                            type="tel"
                            name="phone"
                            className="form-control"
                            placeholder="Enter your phone number"
                            value={formData.phone}
                            onChange={handleChange}
                            inputMode="numeric"
                            pattern="[0-9]{10,15}"
                            maxLength={15}
                            autoComplete="tel"
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Select Your Area</label>
                        <select
                            name="areaId"
                            className="form-select"
                            value={formData.areaId}
                            onChange={handleChange}
                            disabled={loadingAreas || areas.length === 0}
                            required
                        >
                            <option value="">
                                {loadingAreas
                                    ? 'Loading areas...'
                                    : 'Select your area'}
                            </option>

                            {areas.map((area) => (
                                <option
                                    key={area.areaId}
                                    value={area.areaId}
                                >
                                    {area.areaName} - {area.ward?.wardName || 'Ward'}
                                </option>
                            ))}
                        </select>

                        {!loadingAreas && areas.length === 0 && (
                            <small className="text-danger">
                                No active areas are currently available.
                            </small>
                        )}
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Password</label>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            className="form-control"
                            placeholder="Create a password"
                            value={formData.password}
                            onChange={handleChange}
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">Confirm Password</label>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            name="confirmPassword"
                            className="form-control"
                            placeholder="Re-enter your password"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    <div className="form-check mb-3">
                        <input
                            type="checkbox"
                            id="showRegistrationPassword"
                            className="form-check-input"
                            checked={showPassword}
                            onChange={(event) =>
                                setShowPassword(event.target.checked)
                            }
                        />
                        <label
                            className="form-check-label"
                            htmlFor="showRegistrationPassword"
                        >
                            Show password
                        </label>
                    </div>

                    <div className="registration-password-hint">
                        Password must contain at least 8 characters,
                        including uppercase, lowercase, number and
                        special character.
                    </div>

                    <button
                        type="submit"
                        className="btn btn-success w-100 mt-3"
                        disabled={submitting || loadingAreas || areas.length === 0}
                    >
                        {submitting ? 'Creating Account...' : 'Create Account'}
                    </button>

                </form>

                <div className="registration-login-link">
                    Already have an account?{' '}
                    <Link to="/login/citizen">Login here</Link>
                </div>

                <div className="registration-home-link">
                    <Link to="/">Back to Home</Link>
                </div>

            </div>
        </div>
    )
}

export default CitizenRegistration
