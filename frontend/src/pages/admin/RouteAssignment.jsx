
import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import '../../styles/admin/RouteAssignment.css'
import { useLanguage } from '../../context/useLanguage'
import { translations } from '../../i18n/translations'

function RouteAssignment() {
    const { language } = useLanguage()
    const t = translations[language] || translations.en

    const [routes, setRoutes] = useState([])
    const [wards, setWards] = useState([])
    const [areas, setAreas] = useState([])
    const [drivers, setDrivers] = useState([])
    const [users, setUsers] = useState([])
    const [vehicles, setVehicles] = useState([])

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [deletingRouteId, setDeletingRouteId] = useState(null)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [editingRoute, setEditingRoute] = useState(null)

    const [form, setForm] = useState({
        routeName: '',
        wardId: '',
        driverId: '',
        vehicleId: '',
        areaIds: []
    })

    // Load route assignment data
    const loadData = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            const [
                routeResponse,
                wardResponse,
                areaResponse,
                driverResponse,
                userResponse,
                vehicleResponse
            ] = await Promise.all([
                api.get('/routes'),
                api.get('/wards'),
                api.get('/areas'),
                api.get('/drivers'),
                api.get('/users'),
                api.get('/vehicles')
            ])

            setRoutes(routeResponse.data)
            setWards(wardResponse.data)
            setAreas(areaResponse.data)
            setDrivers(driverResponse.data)
            setUsers(userResponse.data)
            setVehicles(vehicleResponse.data)

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                t.unableToLoadRoutes
            )
        } finally {
            setLoading(false)
        }
    }, [t.unableToLoadRoutes])

    // Initial data loading
    useEffect(() => {
        const timer = setTimeout(() => {
            loadData()
        }, 0)

        return () => clearTimeout(timer)
    }, [loadData])

    const activeRoutes = routes.filter(route => route.isActive)

    const availableDrivers = useMemo(() => {
        return drivers.filter(driver => {
            if (driver.employmentStatus !== 'ACTIVE') {
                return false
            }

            const assignedElsewhere = activeRoutes.some(route =>
                route.driverId === driver.driverId &&
                route.routeId !== editingRoute?.routeId
            )

            return !assignedElsewhere
        })
    }, [drivers, activeRoutes, editingRoute])

    const availableVehicles = useMemo(() => {
        if (!form.driverId) {
            return []
        }

        return vehicles.filter(vehicle => {
            if (vehicle.vehicleStatus === 'MAINTENANCE') {
                return false
            }

            if (String(vehicle.assignedDriverId) !== String(form.driverId)) {
                return false
            }

            const assignedElsewhere = activeRoutes.some(route =>
                route.vehicleId === vehicle.vehicleId &&
                route.routeId !== editingRoute?.routeId
            )

            return !assignedElsewhere
        })
    }, [vehicles, form.driverId, activeRoutes, editingRoute])

    const selectedWardAreas = areas.filter(area =>
        area.isActive &&
        Number(area.ward?.wardId) === Number(form.wardId)
    )

    const getDriverName = driverId => {
        const driver = drivers.find(item => item.driverId === driverId)

        if (!driver) return t.unknownDriver

        const user = users.find(item => item.userId === driver.userId)

        return user?.fullName || t.driverName + ' #' + driver.driverId
    }

    const getWardName = wardId => {
        const ward = wards.find(item => item.wardId === wardId)
        return ward?.wardName || t.unknownWard
    }

    const getVehicleName = vehicleId => {
        const vehicle = vehicles.find(item => item.vehicleId === vehicleId)
        return vehicle?.registrationNumber || t.unknownVehicle
    }

    const resetForm = () => {
        setForm({
            routeName: '',
            wardId: '',
            driverId: '',
            vehicleId: '',
            areaIds: []
        })

        setEditingRoute(null)
        setError('')
        setSuccess('')
    }

    const handleChange = event => {
        const { name, value } = event.target

        setForm(previous => ({
            ...previous,
            [name]: value,
            ...(name === 'driverId' ? { vehicleId: '' } : {}),
            ...(name === 'wardId' ? { areaIds: [] } : {})
        }))
    }

    const handleAreaSelection = areaId => {
        setForm(previous => {
            const selected = previous.areaIds.includes(areaId)

            return {
                ...previous,
                areaIds: selected
                    ? previous.areaIds.filter(id => id !== areaId)
                    : [...previous.areaIds, areaId]
            }
        })
    }

    const moveArea = (index, direction) => {
        setForm(previous => {
            const updated = [...previous.areaIds]
            const newIndex = index + direction

            if (newIndex < 0 || newIndex >= updated.length) {
                return previous
            }

            ;[updated[index], updated[newIndex]] =
                [updated[newIndex], updated[index]]

            return {
                ...previous,
                areaIds: updated
            }
        })
    }

    const handleEdit = route => {
        setEditingRoute(route)

        setForm({
            routeName: route.routeName,
            wardId: String(route.wardId),
            driverId: String(route.driverId),
            vehicleId: String(route.vehicleId),
            areaIds: [...route.areas]
                .sort((a, b) => a.stopOrder - b.stopOrder)
                .map(area => area.areaId)
        })

        setError('')
        setSuccess('')

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        })
    }

    const handleSubmit = async event => {
        event.preventDefault()

        setError('')
        setSuccess('')

        if (
            !form.routeName.trim() ||
            !form.wardId ||
            !form.driverId ||
            !form.vehicleId ||
            form.areaIds.length === 0
        ) {
            setError(t.routeCompleteFields)
            return
        }

        const payload = {
            routeName: form.routeName.trim(),
            wardId: Number(form.wardId),
            driverId: Number(form.driverId),
            vehicleId: Number(form.vehicleId),
            areaIds: form.areaIds
        }

        try {
            setSaving(true)

            if (editingRoute) {
                await api.put(`/routes/${editingRoute.routeId}`, payload)
                setSuccess(t.routeUpdatedSuccess)
            } else {
                await api.post('/routes', payload)
                setSuccess(t.routeCreatedSuccess)
            }

            resetForm()
            await loadData()

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                t.routeSaveError
            )
        } finally {
            setSaving(false)
        }
    }

    const handleStatusChange = async route => {
        if (!window.confirm(
            route.isActive
                ? t.confirmDeactivateRoute
                : t.confirmActivateRoute
        )) {
            return
        }

        setError('')
        setSuccess('')

        try {
            await api.patch(
                `/routes/${route.routeId}/status`,
                null,
                {
                    params: {
                        isActive: !route.isActive
                    }
                }
            )

            setSuccess(t.routeStatusSuccess)
            await loadData()

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                t.routeStatusError
            )
        }
    }

    // Permanently delete a route when it has no linked history
    const handleDeleteRoute = async route => {
        const confirmed = window.confirm(
            `Are you sure you want to permanently delete "${route.routeName}"?\n\n` +
            'This action cannot be undone.\n\n' +
            'Routes with linked schedules or service-run history cannot be deleted.'
        )

        if (!confirmed) return

        try {
            setDeletingRouteId(route.routeId)
            setError('')
            setSuccess('')

            await api.delete(`/routes/${route.routeId}`)

            if (editingRoute?.routeId === route.routeId) {
                resetForm()
            }

            await loadData()

            setSuccess('Route assignment deleted successfully.')
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Unable to delete route. If this route has schedules or service history, deactivate it instead.'
            )
        } finally {
            setDeletingRouteId(null)
        }
    }

    const getAreaNames = route => {
        return [...route.areas]
            .sort((a, b) => a.stopOrder - b.stopOrder)
            .map(area => area.areaName)
            .join(' → ')
    }

    return (
        <div className="route-assignment">

            <div className="route-page-header">
                <div>
                    <h2>{t.routeAssignmentTitle}</h2>
                    <p>{t.routeAssignmentDescription}</p>
                </div>
            </div>

            {error && (
                <div className="alert alert-danger alert-dismissible">
                    {error}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setError('')}
                    ></button>
                </div>
            )}

            {success && (
                <div className="alert alert-success alert-dismissible">
                    {success}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setSuccess('')}
                    ></button>
                </div>
            )}

            <div className="route-stats">
                <div className="route-stat-card">
                    <span>{t.totalRoutes}</span>
                    <h3>{routes.length}</h3>
                </div>

                <div className="route-stat-card">
                    <span>{t.activeRoutesCount}</span>
                    <h3>{routes.filter(route => route.isActive).length}</h3>
                </div>

                <div className="route-stat-card">
                    <span>{t.inactiveRoutes}</span>
                    <h3>{routes.filter(route => !route.isActive).length}</h3>
                </div>
            </div>

            <div className="route-form-card">
                <h4>
                    {editingRoute
                        ? t.editRouteAssignment
                        : t.createRouteAssignment}
                </h4>

                <form onSubmit={handleSubmit}>
                    <div className="route-form-grid">

                        <div>
                            <label>{t.routeNameLabel}</label>
                            <input
                                type="text"
                                className="form-control"
                                name="routeName"
                                value={form.routeName}
                                onChange={handleChange}
                                placeholder={t.enterRouteName}
                                required
                            />
                        </div>

                        <div>
                            <label>{t.selectWard}</label>
                            <select
                                className="form-control"
                                name="wardId"
                                value={form.wardId}
                                onChange={handleChange}
                                required
                            >
                                <option value="">{t.chooseWard}</option>

                                {wards.filter(ward => ward.isActive).map(ward => (
                                    <option key={ward.wardId} value={ward.wardId}>
                                        {ward.wardName}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label>{t.assignDriverLabel}</label>
                            <select
                                className="form-control"
                                name="driverId"
                                value={form.driverId}
                                onChange={handleChange}
                                required
                            >
                                <option value="">{t.chooseDriver}</option>

                                {availableDrivers.map(driver => (
                                    <option key={driver.driverId} value={driver.driverId}>
                                        {getDriverName(driver.driverId)}
                                    </option>
                                ))}
                            </select>

                            <small>{t.routeDriverAssignmentNote}</small>
                        </div>

                        <div>
                            <label>{t.assignVehicleLabel}</label>
                            <select
                                className="form-control"
                                name="vehicleId"
                                value={form.vehicleId}
                                onChange={handleChange}
                                disabled={!form.driverId}
                                required
                            >
                                <option value="">{t.chooseVehicle}</option>

                                {availableVehicles.map(vehicle => (
                                    <option key={vehicle.vehicleId} value={vehicle.vehicleId}>
                                        {vehicle.registrationNumber} - {vehicle.vehicleType}
                                    </option>
                                ))}
                            </select>

                            <small>{t.routeVehicleAssignmentNote}</small>
                        </div>

                    </div>

                    <div className="route-area-selection">
                        <h5>{t.selectCollectionAreas}</h5>

                        {!form.wardId && (
                            <p className="route-muted">
                                {t.routeSelectWardToViewAreas}
                            </p>
                        )}

                        {form.wardId && selectedWardAreas.length === 0 && (
                            <p className="route-muted">
                                {t.routeNoActiveAreas}
                            </p>
                        )}

                        {selectedWardAreas.map(area => (
                            <label className="route-area-option" key={area.areaId}>
                                <input
                                    type="checkbox"
                                    checked={form.areaIds.includes(area.areaId)}
                                    onChange={() => handleAreaSelection(area.areaId)}
                                />

                                <span>
                                    {area.areaName} ({area.pincode})
                                </span>
                            </label>
                        ))}
                    </div>

                    {form.areaIds.length > 0 && (
                        <div className="route-stop-order">
                            <h5>{t.collectionStopOrder}</h5>

                            <p className="route-muted">
                                {t.arrangeAreas}
                            </p>

                            {form.areaIds.map((areaId, index) => {
                                const area = areas.find(item => item.areaId === areaId)

                                return (
                                    <div className="route-stop-item" key={areaId}>
                                        <span className="route-stop-number">
                                            {index + 1}
                                        </span>

                                        <span className="route-stop-name">
                                            {area?.areaName}
                                        </span>

                                        <div className="route-stop-actions">
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-light"
                                                disabled={index === 0}
                                                onClick={() => moveArea(index, -1)}
                                            >
                                                ↑
                                            </button>

                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-light"
                                                disabled={index === form.areaIds.length - 1}
                                                onClick={() => moveArea(index, 1)}
                                            >
                                                ↓
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}

                    <div className="route-form-actions">
                        <button
                            type="submit"
                            className="btn btn-success"
                            disabled={saving || loading}
                        >
                            {saving
                                ? t.savingRoute
                                : editingRoute
                                    ? t.updateRoute
                                    : t.createRoute}
                        </button>

                        {editingRoute && (
                            <button
                                type="button"
                                className="btn btn-secondary"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                {t.cancelEdit}
                            </button>
                        )}
                    </div>

                    <small className="route-form-note">
                        A driver and vehicle can be assigned to only one active route at a time.
                        The backend validates assignments before saving.
                    </small>
                </form>
            </div>

            <div className="route-table-card">
                <h4>{t.existingRoutes}</h4>

                {loading ? (
                    <p className="route-muted">{t.loadingRoutes}</p>
                ) : routes.length === 0 ? (
                    <p className="route-muted">{t.noRoutesCreated}</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table route-table">
                            <thead>
                                <tr>
                                    <th>{t.routeColumn}</th>
                                    <th>{t.wardColumn}</th>
                                    <th>{t.driverColumn}</th>
                                    <th>{t.vehicleColumn}</th>
                                    <th>{t.collectionAreasStopOrder}</th>
                                    <th>{t.statusColumn}</th>
                                    <th>{t.routeActions}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {routes.map(route => (
                                    <tr key={route.routeId}>
                                        <td>
                                            <strong>{route.routeName}</strong>
                                            <small className="route-id">
                                                {t.id}: {route.routeId}
                                            </small>
                                        </td>

                                        <td>{getWardName(route.wardId)}</td>
                                        <td>{getDriverName(route.driverId)}</td>
                                        <td>{getVehicleName(route.vehicleId)}</td>

                                        <td className="route-area-list">
                                            {getAreaNames(route)}
                                        </td>

                                        <td>
                                            <span className={`route-status ${route.isActive ? 'active' : 'inactive'}`}>
                                                {route.isActive
                                                    ? t.routeActiveLabel
                                                    : t.routeInactiveLabel}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="route-action-buttons">
                                                <button
                                                    type="button"
                                                    className="btn btn-primary"
                                                    onClick={() => handleEdit(route)}
                                                >
                                                    {t.editRouteAction}
                                                </button>

                                                <button
                                                    type="button"
                                                    className={`btn ${route.isActive ? 'btn-danger' : 'btn-success'}`}
                                                    onClick={() => handleStatusChange(route)}
                                                >
                                                    {route.isActive
                                                        ? t.deactivateRouteAction
                                                        : t.activateRouteAction}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-outline-danger"
                                                    onClick={() => handleDeleteRoute(route)}
                                                    disabled={deletingRouteId === route.routeId}
                                                >
                                                    {deletingRouteId === route.routeId
                                                        ? 'Deleting...'
                                                        : 'Delete'}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

        </div>
    )
}

export default RouteAssignment
