
import { useEffect, useState } from 'react'
import api from '../../services/api'
import '../../styles/admin/DriverManagement.css'
import { useLanguage } from '../../context/useLanguage'
import { translations } from '../../i18n/translations'

function DriverManagement() {
    const { language } = useLanguage()
    const t = translations[language] || translations.en

    const [drivers, setDrivers] = useState([])
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [editingDriver, setEditingDriver] = useState(null)

    const emptyForm = {
        fullName: '',
        email: '',
        phone: '',
        password: '',
        licenseNumber: '',
        joiningDate: '',
    }

    const [form, setForm] = useState(emptyForm)

    const loadDrivers = async () => {
        try {
            const [driverResponse, userResponse] = await Promise.all([
                api.get('/drivers'),
                api.get('/users'),
            ])

            setDrivers(driverResponse.data)
            setUsers(userResponse.data.filter(user => user.role === 'DRIVER'))
        } catch (err) {
            setError(
                err.response?.data?.message ||
                t.unableToLoadDrivers ||
                'Unable to load drivers.'
            )
        }
    }

    useEffect(() => {
        let ignore = false

        const fetchDrivers = async () => {
            try {
                const [driverResponse, userResponse] = await Promise.all([
                    api.get('/drivers'),
                    api.get('/users'),
                ])

                if (!ignore) {
                    setDrivers(driverResponse.data)
                    setUsers(userResponse.data.filter(user => user.role === 'DRIVER'))
                    setError('')
                }
            } catch (err) {
                if (!ignore) {
                    setError(
                        err.response?.data?.message ||
                        t.unableToLoadDrivers ||
                        'Unable to load drivers.'
                    )
                }
            } finally {
                if (!ignore) setLoading(false)
            }
        }

        fetchDrivers()

        return () => {
            ignore = true
        }
  }, [t.unableToLoadDrivers])

    const getDriverUser = (driver) =>
        users.find(user => user.userId === driver.userId)

    const handleChange = (e) => {
        const { name, value } = e.target
        setForm(previous => ({ ...previous, [name]: value }))
    }

    const resetForm = () => {
        setForm(emptyForm)
        setEditingDriver(null)
        setError('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setSuccess('')

        try {
            setSaving(true)

            if (editingDriver) {
                await api.put(`/drivers/${editingDriver.driverId}`, {
                    fullName: form.fullName.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim(),
                    licenseNumber: form.licenseNumber.trim(),
                    joiningDate: form.joiningDate || null,
                })

                setSuccess('Driver details updated successfully.')
            } else {
                await api.post('/drivers', {
                    fullName: form.fullName.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim(),
                    password: form.password,
                    licenseNumber: form.licenseNumber.trim(),
                    joiningDate: form.joiningDate || null,
                })

                setSuccess('Driver registered successfully.')
            }

            resetForm()
            await loadDrivers()
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Unable to save driver details.'
            )
        } finally {
            setSaving(false)
        }
    }

    const handleEdit = (driver) => {
        const user = getDriverUser(driver)

        if (!user) {
            setError('Unable to find the user account linked to this driver.')
            return
        }

        setEditingDriver(driver)

        setForm({
            fullName: user.fullName || '',
            email: user.email || '',
            phone: user.phone || '',
            password: '',
            licenseNumber: driver.licenseNumber || '',
            joiningDate: driver.joiningDate || '',
        })

        setError('')
        setSuccess('')

        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const handlePasswordReset = async (driver) => {
        const newPassword = window.prompt(
            `Enter the new password for ${getDriverUser(driver)?.fullName || 'this driver'}:`
        )

        if (newPassword === null) return

        if (!newPassword.trim()) {
            setError('Password cannot be empty.')
            return
        }

        setError('')
        setSuccess('')

        try {
            await api.patch(`/drivers/${driver.driverId}/password`, {
                newPassword,
            })

            setSuccess('Driver password reset successfully.')
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Unable to reset driver password.'
            )
        }
    }

    const handleDelete = async (driver) => {
        const user = getDriverUser(driver)

        const confirmed = window.confirm(
            `Are you sure you want to permanently delete ${user?.fullName || 'this driver'} and the linked user account? This action cannot be undone.`
        )

        if (!confirmed) return

        setError('')
        setSuccess('')

        try {
            await api.delete(`/drivers/${driver.driverId}`)

            if (editingDriver?.driverId === driver.driverId) {
                resetForm()
            }

            setSuccess('Driver deleted successfully.')
            await loadDrivers()
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Unable to delete driver. Deactivate the driver if records depend on this account.'
            )
        }
    }

    const handleStatusChange = async (driver) => {
        const newStatus =
            driver.employmentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'

        const confirmed = window.confirm(
            newStatus === 'INACTIVE'
                ? 'Are you sure you want to deactivate this driver?'
                : 'Are you sure you want to activate this driver?'
        )

        if (!confirmed) return

        setError('')
        setSuccess('')

        try {
            await api.patch(
                `/drivers/${driver.driverId}/status`,
                null,
                { params: { employmentStatus: newStatus } }
            )

            setSuccess('Driver status updated successfully.')
            await loadDrivers()
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to update driver status.'
            )
        }
    }

    const activeCount = drivers.filter(
        driver => driver.employmentStatus === 'ACTIVE'
    ).length

    const inactiveCount = drivers.length - activeCount

    return (
        <div className="driver-management">
            <div className="driver-page-header">
                <div>
                    <h2>{t.driverManagementTitle || 'Driver Management'}</h2>
                    <p>{t.driverManagementDescription || 'Manage municipal waste collection driver accounts.'}</p>
                </div>
            </div>

            <div className="driver-stats">
                <div className="driver-stat-card">
                    <span>{t.totalDrivers || 'Total Drivers'}</span>
                    <h3>{drivers.length}</h3>
                </div>

                <div className="driver-stat-card">
                    <span>{t.activeDriversCount || 'Active Drivers'}</span>
                    <h3>{activeCount}</h3>
                </div>

                <div className="driver-stat-card">
                    <span>{t.inactiveDrivers || 'Inactive Drivers'}</span>
                    <h3>{inactiveCount}</h3>
                </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            <div className="driver-form-card">
                <h4>
                    {editingDriver
                        ? 'Edit Driver Details'
                        : t.registerNewDriver || 'Register New Driver'}
                </h4>

                <form onSubmit={handleSubmit}>
                    <div className="driver-form-grid">
                        <div>
                            <label>{t.fullName || 'Full Name'}</label>
                            <input
                                type="text"
                                name="fullName"
                                className="form-control"
                                value={form.fullName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>{t.driverEmailAddress || 'Email Address'}</label>
                            <input
                                type="email"
                                name="email"
                                className="form-control"
                                value={form.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>{t.registeredPhoneNumber || 'Registered Phone Number'}</label>
                            <input
                                type="tel"
                                name="phone"
                                className="form-control"
                                value={form.phone}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {!editingDriver && (
                            <div>
                                <label>{t.temporaryPassword || 'Temporary Password'}</label>
                                <input
                                    type="password"
                                    name="password"
                                    className="form-control"
                                    value={form.password}
                                    onChange={handleChange}
                                    minLength="8"
                                    required
                                />
                                <small>
                                    {t.passwordRequirement ||
                                        'Password must contain at least 8 characters, including uppercase and lowercase letters, a number and a symbol.'}
                                </small>
                            </div>
                        )}

                        <div>
                            <label>{t.drivingLicenseNumber || 'Driving License Number'}</label>
                            <input
                                type="text"
                                name="licenseNumber"
                                className="form-control"
                                value={form.licenseNumber}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div>
                            <label>{t.joiningDate || 'Joining Date'}</label>
                            <input
                                type="date"
                                name="joiningDate"
                                className="form-control"
                                value={form.joiningDate}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    <div className="driver-form-actions">
                        <button
                            type="submit"
                            className="btn btn-success"
                            disabled={saving}
                        >
                            {saving
                                ? 'Please wait...'
                                : editingDriver
                                    ? 'Update Driver'
                                    : 'Create Driver Account'}
                        </button>

                        {editingDriver && (
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetForm}
                            >
                                {t.cancel || 'Cancel'}
                            </button>
                        )}
                    </div>

                    {!editingDriver && (
                        <small className="driver-form-note">
                            {t.driverVerificationMessage ||
                                'Only create an account after completing the required municipal-office verification. The account will automatically receive the DRIVER role.'}
                        </small>
                    )}
                </form>
            </div>

            <div className="driver-table-card">
                <h4>{t.registeredDrivers || 'Registered Drivers'}</h4>

                {loading ? (
                    <p>{t.loadingDrivers || 'Loading drivers...'}</p>
                ) : drivers.length === 0 ? (
                    <p>{t.noDriversRegistered || 'No drivers registered.'}</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table driver-table">
                            <thead>
                                <tr>
                                    <th>{t.id || 'ID'}</th>
                                    <th>{t.driverName || 'Driver Name'}</th>
                                    <th>{t.email || 'Email'}</th>
                                    <th>{t.driverPhone || 'Phone'}</th>
                                    <th>{t.licenseNumber || 'License Number'}</th>
                                    <th>{t.joiningDate || 'Joining Date'}</th>
                                    <th>{t.status || 'Status'}</th>
                                    <th>{t.actions || 'Actions'}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {drivers.map(driver => {
                                    const user = getDriverUser(driver)

                                    return (
                                        <tr key={driver.driverId}>
                                            <td>{driver.driverId}</td>
                                            <td>{user?.fullName || 'Unavailable'}</td>
                                            <td>{user?.email || 'Unavailable'}</td>
                                            <td>{user?.phone || 'Unavailable'}</td>
                                            <td>{driver.licenseNumber}</td>
                                            <td>{driver.joiningDate || 'Not provided'}</td>

                                            <td>
                                                <span
                                                    className={`driver-status ${
                                                        driver.employmentStatus === 'ACTIVE'
                                                            ? 'active'
                                                            : 'inactive'
                                                    }`}
                                                >
                                                    {driver.employmentStatus === 'ACTIVE'
                                                        ? 'Active'
                                                        : 'Inactive'}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="driver-action-buttons">
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-primary"
                                                        onClick={() => handleEdit(driver)}
                                                    >
                                                        {t.edit || 'Edit'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-success"
                                                        onClick={() => handlePasswordReset(driver)}
                                                    >
                                                        Reset Password
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={`btn btn-sm ${
                                                            driver.employmentStatus === 'ACTIVE'
                                                                ? 'btn-danger'
                                                                : 'btn-success'
                                                        }`}
                                                        onClick={() => handleStatusChange(driver)}
                                                    >
                                                        {driver.employmentStatus === 'ACTIVE'
                                                            ? t.deactivate || 'Deactivate'
                                                            : t.activate || 'Activate'}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-danger"
                                                        onClick={() => handleDelete(driver)}
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default DriverManagement
