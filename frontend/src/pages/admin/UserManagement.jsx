
import { useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import '../../styles/admin/UserManagement.css'
import { useLanguage } from '../../context/useLanguage'
import { translations } from '../../i18n/translations'

function UserManagement() {
    const { language } = useLanguage()
    const t = translations[language] || translations.en

    const [citizens, setCitizens] = useState([])
    const [areas, setAreas] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [selectedCitizen, setSelectedCitizen] = useState(null)
    const [editingCitizen, setEditingCitizen] = useState(null)
    const [saving, setSaving] = useState(false)
    const [deletingCitizenId, setDeletingCitizenId] = useState(null)

    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        phone: '',
        areaId: '',
        password: ''
    })

    useEffect(() => {
        let ignore = false

        const fetchData = async () => {
            try {
                setLoading(true)
                setError('')

                const [usersResponse, areasResponse] = await Promise.all([
                    api.get('/users'),
                    api.get('/areas')
                ])

                if (ignore) return

                const citizenUsers = usersResponse.data.filter(
                    user => user.role === 'CITIZEN'
                )

                setCitizens(citizenUsers)
                setAreas(areasResponse.data)
            } catch (err) {
                if (!ignore) {
                    setError(
                        err.response?.data?.message ||
                        t.unableToLoadCitizens
                    )
                }
            } finally {
                if (!ignore) {
                    setLoading(false)
                }
            }
        }

        fetchData()

        return () => {
            ignore = true
        }
    }, [t.unableToLoadCitizens])

    const loadCitizens = async () => {
        const response = await api.get('/users')

        const citizenUsers = response.data.filter(
            user => user.role === 'CITIZEN'
        )

        setCitizens(citizenUsers)

        return citizenUsers
    }

    const filteredCitizens = useMemo(() => {
        return citizens.filter(citizen => {
            const searchText = search.toLowerCase()

            const matchesSearch =
                (citizen.fullName || '').toLowerCase().includes(searchText) ||
                (citizen.email || '').toLowerCase().includes(searchText) ||
                (citizen.phone || '').toLowerCase().includes(searchText)

            const matchesStatus =
                statusFilter === 'ALL' ||
                (statusFilter === 'ACTIVE' && citizen.isActive) ||
                (statusFilter === 'INACTIVE' && !citizen.isActive)

            return matchesSearch && matchesStatus
        })
    }, [citizens, search, statusFilter])

    const activeCount = citizens.filter(
        citizen => citizen.isActive
    ).length

    const inactiveCount = citizens.length - activeCount

    const openEditForm = citizen => {
        setEditingCitizen(citizen)

        setFormData({
            fullName: citizen.fullName || '',
            email: citizen.email || '',
            phone: citizen.phone || '',
            areaId: citizen.areaId ?? '',
            password: ''
        })

        setSelectedCitizen(null)
        setError('')
        setSuccess('')
    }

    const closeEditForm = () => {
        setEditingCitizen(null)

        setFormData({
            fullName: '',
            email: '',
            phone: '',
            areaId: '',
            password: ''
        })
    }

    const handleInputChange = event => {
        const { name, value } = event.target

        setFormData(previous => ({
            ...previous,
            [name]: value
        }))
    }

    const handleUpdate = async event => {
        event.preventDefault()

        if (!editingCitizen) return

        try {
            setSaving(true)
            setError('')
            setSuccess('')

            const requestData = {
                fullName: formData.fullName.trim(),
                email: formData.email.trim(),
                phone: formData.phone.trim(),
                role: 'CITIZEN',
                areaId: formData.areaId === ''
                    ? null
                    : Number(formData.areaId)
            }

            if (formData.password.trim()) {
                requestData.password = formData.password
            }

            await api.put(
                `/users/${editingCitizen.userId}`,
                requestData
            )

            await loadCitizens()

            setSuccess(t.citizenUpdated)
            closeEditForm()
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                t.unableToSaveCitizen
            )
        } finally {
            setSaving(false)
        }
    }

    const handleStatusChange = async citizen => {
        const confirmed = window.confirm(
            citizen.isActive
                ? t.confirmDeactivateCitizen
                : t.confirmActivateCitizen
        )

        if (!confirmed) return

        try {
            setError('')
            setSuccess('')

            await api.patch(
                `/users/${citizen.userId}/status`,
                null,
                {
                    params: {
                        isActive: !citizen.isActive
                    }
                }
            )

            await loadCitizens()

            setSuccess(t.citizenStatusUpdated)
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                t.unableToUpdateCitizenStatus
            )
        }
    }

    const handleDeleteCitizen = async citizen => {
        const confirmed = window.confirm(
            `Are you sure you want to permanently delete ${citizen.fullName}?\n\nThis action cannot be undone.`
        )

        if (!confirmed) return

        try {
            setDeletingCitizenId(citizen.userId)
            setError('')
            setSuccess('')

            await api.delete(`/users/${citizen.userId}`)

            if (selectedCitizen?.userId === citizen.userId) {
                setSelectedCitizen(null)
            }

            await loadCitizens()

            setSuccess('Citizen account deleted successfully.')
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Unable to delete citizen account.'
            )
        } finally {
            setDeletingCitizenId(null)
        }
    }

    const getAreaName = areaId => {
        if (!areaId) return t.noAreaAssigned

        const area = areas.find(
            item => item.areaId === areaId
        )

        return area?.areaName || t.noAreaAssigned
    }

    return (
        <div className="container-fluid py-3 ww-user-page">

            <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold mb-1">
                        {t.userManagementTitle}
                    </h2>
                    <p className="text-muted mb-0">
                        {t.userManagementDescription}
                    </p>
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

            {/* Summary cards */}
            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className="ww-user-stat-card">
                        <div className="card-body">
                            <p className="text-muted mb-1">
                                {t.totalCitizens}
                            </p>
                            <h3 className="fw-bold mb-0">
                                {citizens.length}
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="ww-user-stat-card">
                        <div className="card-body">
                            <p className="text-muted mb-1">
                                {t.activeCitizens}
                            </p>
                            <h3 className="fw-bold text-success mb-0">
                                {activeCount}
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="ww-user-stat-card">
                        <div className="card-body">
                            <p className="text-muted mb-1">
                                {t.inactiveCitizens}
                            </p>
                            <h3 className="fw-bold text-danger mb-0">
                                {inactiveCount}
                            </h3>
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit citizen form */}
            {editingCitizen && (
                <div className="card border-0 shadow-sm mb-4">
                    <div className="card-header bg-white py-3">
                        <h5 className="fw-bold mb-0">
                            {t.editCitizenDetails}
                        </h5>
                    </div>

                    <div className="card-body">
                        <form onSubmit={handleUpdate}>
                            <div className="row g-3">

                                <div className="col-md-6">
                                    <label className="form-label">
                                        {t.fullName}
                                    </label>
                                    <input
                                        type="text"
                                        name="fullName"
                                        className="form-control"
                                        value={formData.fullName}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">
                                        {t.email}
                                    </label>
                                    <input
                                        type="email"
                                        name="email"
                                        className="form-control"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">
                                        {t.phone}
                                    </label>
                                    <input
                                        type="tel"
                                        name="phone"
                                        className="form-control"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>

                                <div className="col-md-6">
                                    <label className="form-label">
                                        {t.assignedArea}
                                    </label>
                                    <select
                                        name="areaId"
                                        className="form-select"
                                        value={formData.areaId}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">
                                            {t.noAreaAssigned}
                                        </option>

                                        {areas.map(area => (
                                            <option
                                                key={area.areaId}
                                                value={area.areaId}
                                            >
                                                {area.areaName}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="col-12">
                                    <label className="form-label">
                                        {t.newPasswordOptional}
                                    </label>
                                    <input
                                        type="password"
                                        name="password"
                                        className="form-control"
                                        value={formData.password}
                                        onChange={handleInputChange}
                                        placeholder={t.passwordUpdateNote}
                                        autoComplete="new-password"
                                    />
                                    <small className="text-muted">
                                        If entered, the password must contain
                                        at least 8 characters, uppercase and
                                        lowercase letters, a number and a symbol.
                                    </small>
                                </div>

                                <div className="col-12 d-flex gap-2">
                                    <button
                                        type="submit"
                                        className="btn btn-success"
                                        disabled={saving}
                                    >
                                        {saving ? t.saving : t.saveChanges}
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-outline-secondary"
                                        onClick={closeEditForm}
                                        disabled={saving}
                                    >
                                        {t.cancel}
                                    </button>
                                </div>

                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Search and filters */}
            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body">
                    <div className="row g-3">

                        <div className="col-md-8">
                            <label className="form-label">
                                {t.searchCitizens}
                            </label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder={t.searchCitizensPlaceholder}
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">
                                {t.accountStatus}
                            </label>
                            <select
                                className="form-select"
                                value={statusFilter}
                                onChange={event => setStatusFilter(event.target.value)}
                            >
                                <option value="ALL">
                                    {t.allCitizens}
                                </option>
                                <option value="ACTIVE">
                                    {t.active}
                                </option>
                                <option value="INACTIVE">
                                    {t.inactive}
                                </option>
                            </select>
                        </div>

                    </div>
                </div>
            </div>

            {/* Citizen table */}
            <div className="card border-0 shadow-sm">
                <div className="card-header bg-white py-3">
                    <h5 className="fw-bold mb-0">
                        {t.registeredCitizens}
                    </h5>
                </div>

                <div className="card-body p-0">
                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-success"></div>
                            <p className="text-muted mt-2 mb-0">
                                {t.loadingCitizens}
                            </p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th className="ps-3">{t.citizen}</th>
                                        <th>{t.email}</th>
                                        <th>{t.phone}</th>
                                        <th>{t.area}</th>
                                        <th>{t.status}</th>
                                        <th className="text-center">{t.actions}</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredCitizens.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan="6"
                                                className="text-center py-5 text-muted"
                                            >
                                                {t.noCitizensFound}
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredCitizens.map(citizen => (
                                            <tr key={citizen.userId}>
                                                <td className="ps-3">
                                                    <div className="fw-semibold">
                                                        {citizen.fullName}
                                                    </div>
                                                    <small className="text-muted">
                                                        {t.userId}: {citizen.userId}
                                                    </small>
                                                </td>

                                                <td>{citizen.email}</td>
                                                <td>{citizen.phone || '—'}</td>
                                                <td>{getAreaName(citizen.areaId)}</td>

                                                <td>
                                                    <span
                                                        className={`badge ${
                                                            citizen.isActive
                                                                ? 'bg-success'
                                                                : 'bg-danger'
                                                        }`}
                                                    >
                                                        {citizen.isActive
                                                            ? 'ACTIVE'
                                                            : 'INACTIVE'}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="d-flex justify-content-center flex-wrap gap-2">

                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-primary"
                                                            onClick={() => setSelectedCitizen(citizen)}
                                                        >
                                                            {t.view}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-dark"
                                                            onClick={() => openEditForm(citizen)}
                                                        >
                                                            {t.edit}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className={`btn btn-sm ${
                                                                citizen.isActive
                                                                    ? 'btn-outline-danger'
                                                                    : 'btn-outline-success'
                                                            }`}
                                                            onClick={() => handleStatusChange(citizen)}
                                                        >
                                                            {citizen.isActive
                                                                ? t.deactivate
                                                                : t.activate}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-outline-danger"
                                                            onClick={() => handleDeleteCitizen(citizen)}
                                                            disabled={deletingCitizenId === citizen.userId}
                                                        >
                                                            {deletingCitizenId === citizen.userId
                                                                ? 'Deleting...'
                                                                : 'Delete'}
                                                        </button>

                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Citizen details */}
            {selectedCitizen && (
                <div
                    className="modal d-block"
                    tabIndex="-1"
                    style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">

                            <div className="modal-header">
                                <h5 className="modal-title fw-bold">
                                    {t.citizenDetails}
                                </h5>

                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setSelectedCitizen(null)}
                                ></button>
                            </div>

                            <div className="modal-body">
                                <p>
                                    <strong>{t.userId}:</strong>{' '}
                                    {selectedCitizen.userId}
                                </p>

                                <p>
                                    <strong>{t.name}:</strong>{' '}
                                    {selectedCitizen.fullName}
                                </p>

                                <p>
                                    <strong>{t.email}</strong>{' '}
                                    {selectedCitizen.email}
                                </p>

                                <p>
                                    <strong>{t.phone}</strong>{' '}
                                    {selectedCitizen.phone || t.notProvided}
                                </p>

                                <p>
                                    <strong>{t.area}</strong>{' '}
                                    {getAreaName(selectedCitizen.areaId)}
                                </p>

                                <p>
                                    <strong>{t.citizenRole}:</strong> CITIZEN
                                </p>

                                <p className="mb-0">
                                    <strong>{t.status}</strong>{' '}
                                    {selectedCitizen.isActive
                                        ? t.active
                                        : t.inactive}
                                </p>
                            </div>

                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setSelectedCitizen(null)}
                                >
                                    Close
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-success"
                                    onClick={() => openEditForm(selectedCitizen)}
                                >
                                    Edit Citizen
                                </button>
                            </div>

                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}

export default UserManagement
