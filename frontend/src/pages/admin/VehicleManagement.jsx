
import { useEffect, useState } from 'react'
import api from '../../services/api'
import { useLanguage } from '../../context/useLanguage'
import { translations } from '../../i18n/translations'
import '../../styles/admin/VehicleManagement.css'


function VehicleManagement() {
    const { language } = useLanguage()
    const t = translations[language] || translations.en

    const [vehicles, setVehicles] = useState([])
    const [drivers, setDrivers] = useState([])
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [editingVehicle, setEditingVehicle] = useState(null)
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')

    const initialForm = {
        registrationNumber: '',
        vehicleType: 'DUMP_TRUCK',
        capacity: '',
        assignedDriverId: '',
        vehicleStatus: 'AVAILABLE',
    }

    const [form, setForm] = useState(initialForm)

    const getErrorMessage = (err, fallback) => {
        return err.response?.data?.error ||
            err.response?.data?.message ||
            fallback
    }

	const loadData = async () => {
	    try {
	        const [vehicleResponse, driverResponse, userResponse] =
	            await Promise.all([
	                api.get('/vehicles'),
	                api.get('/drivers'),
	                api.get('/users'),
	            ])

	        setVehicles(vehicleResponse.data)
	        setDrivers(driverResponse.data)
	        setUsers(userResponse.data)
	        setError('')
	    } catch (err) {
	        setError(getErrorMessage(err, t.unableToLoadVehicles))
	    } finally {
	        setLoading(false)
	    }
	}

	useEffect(() => {
	    let ignore = false

	    async function fetchInitialData() {
	        try {
	            const [vehicleResponse, driverResponse, userResponse] =
	                await Promise.all([
	                    api.get('/vehicles'),
	                    api.get('/drivers'),
	                    api.get('/users'),
	                ])

	            if (ignore) return

	            setVehicles(vehicleResponse.data)
	            setDrivers(driverResponse.data)
	            setUsers(userResponse.data)

	        } catch (err) {
	            if (ignore) return

	            setError(
	                getErrorMessage(err, t.unableToLoadVehicles)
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
	}, [t.unableToLoadVehicles])

    const getDriverName = (driverId) => {
        const driver = drivers.find(
            item => Number(item.driverId) === Number(driverId)
        )

        if (!driver) return t.notAssigned

        const user = users.find(
            item => Number(item.userId) === Number(driver.userId)
        )

        return user?.fullName || `Driver ${driverId}`
    }

    const getVehicleTypeName = (type) => {
        const types = {
            DUMP_TRUCK: t.dumpTruck,
            COMPACTOR: t.compactor,
            MINI_TRUCK: t.miniTruck,
            TRACTOR: t.tractor,
        }

        return types[type] || type?.replaceAll('_', ' ')
    }

    const getStatusName = (status) => {
        const statuses = {
            AVAILABLE: t.available,
            IN_USE: t.inUse,
            MAINTENANCE: t.maintenance,
        }

        return statuses[status] || status
    }

    const resetForm = () => {
        setForm(initialForm)
        setEditingVehicle(null)
    }

    const handleChange = (event) => {
        const { name, value } = event.target

        setForm(previous => ({
            ...previous,
            [name]: value,
        }))
    }

    const handleEdit = (vehicle) => {
        setEditingVehicle(vehicle)

        setForm({
            registrationNumber: vehicle.registrationNumber || '',
            vehicleType: vehicle.vehicleType || 'DUMP_TRUCK',
            capacity: vehicle.capacity ?? '',
            assignedDriverId: vehicle.assignedDriverId ?? '',
            vehicleStatus: vehicle.vehicleStatus || 'AVAILABLE',
        })

        setError('')
        setSuccess('')
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const handleSubmit = async (event) => {
        event.preventDefault()

        try {
            setSaving(true)
            setError('')
            setSuccess('')

            const payload = {
                registrationNumber: form.registrationNumber.trim(),
                vehicleType: form.vehicleType,
                capacity: Number(form.capacity),
                assignedDriverId: form.assignedDriverId
                    ? Number(form.assignedDriverId)
                    : null,
                vehicleStatus: form.vehicleStatus,
            }

            if (editingVehicle) {
                await api.put(
                    `/vehicles/${editingVehicle.vehicleId}`,
                    payload
                )

                setSuccess(t.vehicleUpdated)
            } else {
                await api.post('/vehicles', payload)
                setSuccess(t.vehicleRegistered)
            }

            resetForm()
            await loadData()
        } catch (err) {
            setError(getErrorMessage(err, t.unableToSaveVehicle))
        } finally {
            setSaving(false)
        }
    }

    const handleStatusChange = async (vehicle) => {
        const newStatus =
            vehicle.vehicleStatus === 'AVAILABLE'
                ? 'MAINTENANCE'
                : 'AVAILABLE'

        const confirmed = window.confirm(
            t.confirmVehicleStatus
                .replace('{number}', vehicle.registrationNumber)
                .replace('{status}', getStatusName(newStatus))
        )

        if (!confirmed) return

        try {
            setError('')
            setSuccess('')

            await api.patch(
                `/vehicles/${vehicle.vehicleId}/status`,
                null,
                {
                    params: { vehicleStatus: newStatus },
                }
            )

            setSuccess(t.vehicleStatusUpdated)
            await loadData()
        } catch (err) {
            setError(
                getErrorMessage(err, t.unableToUpdateVehicleStatus)
            )
        }
    }

    const filteredVehicles = vehicles.filter(vehicle => {
        const matchesSearch =
            vehicle.registrationNumber?.toLowerCase().includes(
                searchTerm.toLowerCase()
            ) ||
            vehicle.vehicleType?.toLowerCase().includes(
                searchTerm.toLowerCase()
            ) ||
            getDriverName(vehicle.assignedDriverId)
                .toLowerCase()
                .includes(searchTerm.toLowerCase())

        const matchesStatus =
            statusFilter === 'ALL' ||
            vehicle.vehicleStatus === statusFilter

        return matchesSearch && matchesStatus
    })

    const availableCount = vehicles.filter(
        vehicle => vehicle.vehicleStatus === 'AVAILABLE'
    ).length

    const inUseCount = vehicles.filter(
        vehicle => vehicle.vehicleStatus === 'IN_USE'
    ).length

    const maintenanceCount = vehicles.filter(
        vehicle => vehicle.vehicleStatus === 'MAINTENANCE'
    ).length

    const activeDrivers = drivers.filter(
        driver => driver.employmentStatus === 'ACTIVE'
    )

    return (
        <div className="vehicle-management-page">

            <div className="vehicle-page-header">
                <div>
                    <span className="vehicle-eyebrow">
                        {t.fleetManagement}
                    </span>

                    <h1>{t.vehicleManagementTitle}</h1>

                    <p>{t.vehicleManagementDescription}</p>
                </div>
            </div>

            {error && (
                <div className="vehicle-alert vehicle-alert-error">
                    {error}
                </div>
            )}

            {success && (
                <div className="vehicle-alert vehicle-alert-success">
                    {success}
                </div>
            )}

            <div className="vehicle-stat-grid">

                <div className="vehicle-stat-card">
                    <span>{t.totalVehicles}</span>
                    <strong>{vehicles.length}</strong>
                </div>

                <div className="vehicle-stat-card">
                    <span>{t.available}</span>
                    <strong>{availableCount}</strong>
                </div>

                <div className="vehicle-stat-card">
                    <span>{t.inUse}</span>
                    <strong>{inUseCount}</strong>
                </div>

                <div className="vehicle-stat-card">
                    <span>{t.maintenance}</span>
                    <strong>{maintenanceCount}</strong>
                </div>

            </div>

            <section className="vehicle-form-card">

                <h2>
                    {editingVehicle
                        ? t.editVehicle
                        : t.registerNewVehicle}
                </h2>

                <form onSubmit={handleSubmit}>

                    <div className="vehicle-form-grid">

                        <div className="vehicle-form-group">
                            <label>{t.registrationNumber}</label>

                            <input
                                type="text"
                                name="registrationNumber"
                                value={form.registrationNumber}
                                onChange={handleChange}
                                placeholder={t.exampleRegistration}
                                required
                            />
                        </div>

                        <div className="vehicle-form-group">
                            <label>{t.vehicleType}</label>

                            <select
                                name="vehicleType"
                                value={form.vehicleType}
                                onChange={handleChange}
                                required
                            >
                                <option value="DUMP_TRUCK">
                                    {t.dumpTruck}
                                </option>

                                <option value="COMPACTOR">
                                    {t.compactor}
                                </option>

                                <option value="MINI_TRUCK">
                                    {t.miniTruck}
                                </option>

                                <option value="TRACTOR">
                                    {t.tractor}
                                </option>
                            </select>
                        </div>

                        <div className="vehicle-form-group">
                            <label>{t.capacity}</label>

                            <input
                                type="number"
                                name="capacity"
                                value={form.capacity}
                                onChange={handleChange}
                                placeholder={t.enterCapacity}
                                min="1"
                                required
                            />
                        </div>

                        <div className="vehicle-form-group">
                            <label>{t.assignDriver}</label>

                            <select
                                name="assignedDriverId"
                                value={form.assignedDriverId}
                                onChange={handleChange}
                            >
                                <option value="">
                                    {t.notAssigned}
                                </option>

                                {activeDrivers.map(driver => (
                                    <option
                                        key={driver.driverId}
                                        value={driver.driverId}
                                    >
                                        {getDriverName(driver.driverId)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="vehicle-form-group">
                            <label>{t.vehicleStatus}</label>

                            <select
                                name="vehicleStatus"
                                value={form.vehicleStatus}
                                onChange={handleChange}
                                required
                            >
                                <option value="AVAILABLE">
                                    {t.available}
                                </option>

                                <option value="IN_USE">
                                    {t.inUse}
                                </option>

                                <option value="MAINTENANCE">
                                    {t.maintenance}
                                </option>
                            </select>
                        </div>

                    </div>

                    <div className="vehicle-form-actions">

                        <button
                            type="submit"
                            disabled={saving}
                            className="vehicle-primary-button"
                        >
                            {saving
                                ? t.saving
                                : editingVehicle
                                    ? t.updateVehicle
                                    : t.registerVehicle}
                        </button>

                        {editingVehicle && (
                            <button
                                type="button"
                                className="vehicle-cancel-button"
                                onClick={resetForm}
                            >
                                {t.cancel}
                            </button>
                        )}

                    </div>

                </form>
            </section>

            <section className="vehicle-table-card">

                <div className="vehicle-table-header">

                    <div>
                        <h2>{t.registeredVehicles}</h2>
                        <p>{t.vehicleTableDescription}</p>
                    </div>

                    <div className="vehicle-filter-group">

                        <input
                            type="search"
                            placeholder={t.searchVehicles}
                            value={searchTerm}
                            onChange={event =>
                                setSearchTerm(event.target.value)
                            }
                        />

                        <select
                            value={statusFilter}
                            onChange={event =>
                                setStatusFilter(event.target.value)
                            }
                        >
                            <option value="ALL">{t.allStatuses}</option>
                            <option value="AVAILABLE">{t.available}</option>
                            <option value="IN_USE">{t.inUse}</option>
                            <option value="MAINTENANCE">{t.maintenance}</option>
                        </select>

                    </div>

                </div>

                {loading ? (
                    <p className="vehicle-empty-message">
                        {t.loadingVehicles}
                    </p>
                ) : (

                    <div className="vehicle-table-wrapper">

                        <table className="vehicle-table">

                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>{t.registrationNumber}</th>
                                    <th>{t.type}</th>
                                    <th>{t.capacity}</th>
                                    <th>{t.assignedDriver}</th>
                                    <th>{t.status}</th>
                                    <th>{t.actions}</th>
                                </tr>
                            </thead>

                            <tbody>

                                {filteredVehicles.map(vehicle => (

                                    <tr key={vehicle.vehicleId}>

                                        <td>#{vehicle.vehicleId}</td>

                                        <td>
                                            <strong>
                                                {vehicle.registrationNumber}
                                            </strong>
                                        </td>

                                        <td>
                                            {getVehicleTypeName(vehicle.vehicleType)}
                                        </td>

                                        <td>{vehicle.capacity}</td>

                                        <td>
                                            {getDriverName(vehicle.assignedDriverId)}
                                        </td>

                                        <td>
                                            <span
                                                className={`vehicle-status-badge ${vehicle.vehicleStatus?.toLowerCase()}`}
                                            >
                                                {getStatusName(vehicle.vehicleStatus)}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="vehicle-action-buttons">

                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(vehicle)}
                                                    className="vehicle-edit-button"
                                                >
                                                    {t.edit}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleStatusChange(vehicle)}
                                                    className="vehicle-status-button"
                                                    disabled={
                                                        vehicle.vehicleStatus === 'IN_USE'
                                                    }
                                                >
                                                    {vehicle.vehicleStatus === 'MAINTENANCE'
                                                        ? t.markAvailable
                                                        : t.maintenance}
                                                </button>

                                            </div>
                                        </td>

                                    </tr>

                                ))}

                                {filteredVehicles.length === 0 && (
                                    <tr>
                                        <td colSpan="7">
                                            <p className="vehicle-empty-message">
                                                {t.noVehiclesFound}
                                            </p>
                                        </td>
                                    </tr>
                                )}

                            </tbody>

                        </table>

                    </div>
                )}

            </section>

        </div>
    )
}

export default VehicleManagement