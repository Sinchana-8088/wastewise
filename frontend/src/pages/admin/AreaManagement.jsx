
import { useCallback, useEffect, useState } from 'react'

import api from '../../services/api'

import { useLanguage } from '../../context/useLanguage'

import { translations } from '../../i18n/translations'

import '../../styles/admin/AreaManagement.css'

function AreaManagement() {

    const { language } = useLanguage()

    const t = translations[language] || translations.en

    const [areas, setAreas] = useState([])

    const [wards, setWards] = useState([])

    const [loading, setLoading] = useState(true)

    const [error, setError] = useState('')

    const [success, setSuccess] = useState('')

    const [showForm, setShowForm] = useState(false)

    const [editingAreaId, setEditingAreaId] = useState(null)

    const [saving, setSaving] = useState(false)

    const [formData, setFormData] = useState({

        areaName: '',

        pincode: '',

        wardId: '',

    })

    const loadData = useCallback(async () => {

        try {

            setError('')

            const [areaResponse, wardResponse] = await Promise.all([

                api.get('/areas'),

                api.get('/wards'),

            ])

            setAreas(areaResponse.data)

            setWards(wardResponse.data)

        } catch (err) {

            setError(

                err.response?.data?.message ||

                t.unableToLoadAreas

            )

        } finally {

            setLoading(false)

        }

    }, [t.unableToLoadAreas])

    useEffect(() => {

        let cancelled = false

        const fetchData = async () => {

            try {

                const [areaResponse, wardResponse] = await Promise.all([

                    api.get('/areas'),

                    api.get('/wards'),

                ])

                if (!cancelled) {

                    setAreas(areaResponse.data)

                    setWards(wardResponse.data)

                }

            } catch (err) {

                if (!cancelled) {

                    setError(

                        err.response?.data?.message ||

                        t.unableToLoadAreas

                    )

                }

            } finally {

                if (!cancelled) {

                    setLoading(false)

                }

            }

        }

        fetchData()

        return () => {

            cancelled = true

        }

    }, [t.unableToLoadAreas])

    const resetForm = () => {

        setFormData({

            areaName: '',

            pincode: '',

            wardId: '',

        })

        setEditingAreaId(null)

        setShowForm(false)

    }

    const handleChange = (event) => {

        const { name, value } = event.target

        setFormData((previous) => ({

            ...previous,

            [name]: value,

        }))

    }

    const handleAdd = () => {

        setError('')

        setSuccess('')

        setFormData({

            areaName: '',

            pincode: '',

            wardId: '',

        })

        setEditingAreaId(null)

        setShowForm(true)

    }

    const handleEdit = (area) => {

        setError('')

        setSuccess('')

        setFormData({

            areaName: area.areaName || '',

            pincode: area.pincode || '',

            wardId: area.ward?.wardId?.toString() || '',

        })

        setEditingAreaId(area.areaId)

        setShowForm(true)

    }

    const handleSubmit = async (event) => {

        event.preventDefault()

        setError('')

        setSuccess('')

        if (!formData.wardId) {

            setError(t.selectWard)

            return

        }

        setSaving(true)

        try {

            const payload = {

                areaName: formData.areaName.trim(),

                pincode: formData.pincode.trim(),

            }

            if (editingAreaId) {

                await api.put(

                    `/areas/${editingAreaId}`,

                    payload,

                    { params: { wardId: formData.wardId } }

                )

                setSuccess(t.areaUpdated)

            } else {

                await api.post('/areas', payload, {

                    params: { wardId: formData.wardId },

                })

                setSuccess(t.areaAdded)

            }

            resetForm()

            await loadData()

        } catch (err) {

            setError(

                err.response?.data?.message ||

                t.unableToSaveArea

            )

        } finally {

            setSaving(false)

        }

    }

    const handleStatusChange = async (area) => {

        setError('')

        setSuccess('')

        const newStatus = !area.isActive

        const confirmationMessage = newStatus

            ? t.confirmActivateArea

            : t.confirmDeactivateArea

        const confirmed = window.confirm(

            `${confirmationMessage}\n\n${area.areaName}`

        )

        if (!confirmed) {

            return

        }

        try {

            await api.patch(`/areas/${area.areaId}/status`, null, {

                params: { isActive: newStatus },

            })

            setSuccess(t.areaStatusUpdated)

            await loadData()

        } catch (err) {

            setError(

                err.response?.data?.message ||

                t.unableToUpdateAreaStatus

            )

        }

    }

    const activeAreas = areas.filter((area) => area.isActive).length

    return (

        <div className="ww-area-page">

            <div className="ww-area-heading">

                <div>

                    <span className="ww-area-eyebrow">

                        {t.locationManagement}

                    </span>

                    <h1>{t.areaManagementTitle}</h1>

                    <p>{t.areaManagementDescription}</p>

                </div>

                <button

                    className="ww-area-add-btn"

                    onClick={handleAdd}

                >

                    + {t.addArea}

                </button>

            </div>

            <div className="ww-area-stats">

                <div className="ww-area-stat-card">

                    <span>{t.totalAreas}</span>

                    <strong>{areas.length}</strong>

                </div>

                <div className="ww-area-stat-card">

                    <span>{t.activeAreas}</span>

                    <strong>{activeAreas}</strong>

                </div>

                <div className="ww-area-stat-card">

                    <span>{t.totalWards}</span>

                    <strong>{wards.length}</strong>

                </div>

            </div>

            {error && (

                <div className="ww-area-alert error">

                    {error}

                </div>

            )}

            {success && (

                <div className="ww-area-alert success">

                    {success}

                </div>

            )}

            {showForm && (

                <div className="ww-area-form-card">

                    <div className="ww-area-form-heading">

                        <div>

                            <h2>

                                {editingAreaId

                                    ? t.editArea

                                    : t.addNewArea}

                            </h2>

                            <p>{t.areaFormDescription}</p>

                        </div>

                        <button

                            type="button"

                            className="ww-area-close-btn"

                            onClick={resetForm}

                            aria-label={t.close}

                        >

                            ×

                        </button>

                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="ww-area-form-grid">

                            <div className="ww-area-field">

                                <label htmlFor="areaName">

                                    {t.areaName} *

                                </label>

                                <input

                                    id="areaName"

                                    name="areaName"

                                    type="text"

                                    value={formData.areaName}

                                    onChange={handleChange}

                                    placeholder={t.enterAreaName}

                                    maxLength={100}

                                    required

                                />

                            </div>

                            <div className="ww-area-field">

                                <label htmlFor="pincode">

                                    {t.pincode}

                                </label>

                                <input

                                    id="pincode"

                                    name="pincode"

                                    type="text"

                                    value={formData.pincode}

                                    onChange={handleChange}

                                    placeholder={t.enterPincode}

                                    maxLength={10}

                                />

                            </div>

                            <div className="ww-area-field">

                                <label htmlFor="wardId">

                                    {t.assignWard} *

                                </label>

                                <select

                                    id="wardId"

                                    name="wardId"

                                    value={formData.wardId}

                                    onChange={handleChange}

                                    required

                                >

                                    <option value="">

                                        {t.selectWard}

                                    </option>

                                    {wards

                                        .filter((ward) => ward.isActive)

                                        .map((ward) => (

                                            <option

                                                key={ward.wardId}

                                                value={ward.wardId}

                                            >

                                                {t.wardNumber

                                                    .replace(

                                                        '{number}',

                                                        ward.wardNumber

                                                    )

                                                    .replace(

                                                        '{name}',

                                                        ward.wardName

                                                    )}

                                            </option>

                                        ))}

                                </select>

                            </div>

                        </div>

                        <div className="ww-area-form-actions">

                            <button

                                type="button"

                                className="ww-area-cancel-btn"

                                onClick={resetForm}

                                disabled={saving}

                            >

                                {t.cancel}

                            </button>

                            <button

                                type="submit"

                                className="ww-area-save-btn"

                                disabled={saving}

                            >

                                {saving

                                    ? t.saving

                                    : editingAreaId

                                        ? t.updateArea

                                        : t.saveArea}

                            </button>

                        </div>

                    </form>

                </div>

            )}

            <div className="ww-area-table-card">

                <div className="ww-area-table-heading">

                    <div>

                        <h2>{t.allAreas}</h2>

                        <p>{t.areaTableDescription}</p>

                    </div>

                    <span className="ww-area-count">

                        {areas.length} {t.areas}

                    </span>

                </div>

                {loading ? (

                    <div className="ww-area-loading">

                        <div className="spinner-border text-success"></div>

                        <p>{t.loadingAreas}</p>

                    </div>

                ) : areas.length === 0 ? (

                    <div className="ww-area-empty">

                        <h3>{t.noAreasFound}</h3>

                        <p>{t.addFirstArea}</p>

                    </div>

                ) : (

                    <div className="ww-area-table-wrapper">

                        <table className="ww-area-table">

                            <thead>

                                <tr>

                                    <th>{t.id}</th>

                                    <th>{t.areaName}</th>

                                    <th>{t.pincode}</th>

                                    <th>{t.ward}</th>

                                    <th>{t.status}</th>

                                    <th>{t.actions}</th>

                                </tr>

                            </thead>

                            <tbody>

                                {areas.map((area) => (

                                    <tr key={area.areaId}>

                                        <td>#{area.areaId}</td>

                                        <td className="ww-area-name">

                                            {area.areaName}

                                        </td>

                                        <td>

                                            {area.pincode || '—'}

                                        </td>

                                        <td>

                                            {area.ward

                                                ? t.wardNumber

                                                    .replace(

                                                        '{number}',

                                                        area.ward.wardNumber

                                                    )

                                                    .replace(

                                                        '{name}',

                                                        area.ward.wardName

                                                    )

                                                : '—'}

                                        </td>

                                        <td>

                                            <span

                                                className={`ww-area-status ${

                                                    area.isActive

                                                        ? 'active'

                                                        : 'inactive'

                                                }`}

                                            >

                                                {area.isActive

                                                    ? t.active

                                                    : t.inactive}

                                            </span>

                                        </td>

                                        <td>

                                            <div className="ww-area-actions">

                                                <button

                                                    className="ww-area-edit-btn"

                                                    onClick={() =>

                                                        handleEdit(area)

                                                    }

                                                >

                                                    {t.edit}

                                                </button>

                                                <button

                                                    className={`ww-area-status-btn ${

                                                        area.isActive

                                                            ? 'deactivate'

                                                            : 'activate'

                                                    }`}

                                                    onClick={() =>

                                                        handleStatusChange(area)

                                                    }

                                                >

                                                    {area.isActive

                                                        ? t.deactivate

                                                        : t.activate}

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

export default AreaManagement
