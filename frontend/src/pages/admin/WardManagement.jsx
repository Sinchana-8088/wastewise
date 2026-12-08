import { useEffect, useState } from 'react'

import api from '../../services/api'

import '../../styles/admin/WardManagement.css'
import { useLanguage } from '../../context/useLanguage'
import { translations } from '../../i18n/translations'


function WardManagement() {
    const { language } = useLanguage()
    const t = translations[language] || translations.en

    const [wards, setWards] = useState([])

    const [loading, setLoading] = useState(true)

    const [error, setError] = useState('')

    const [success, setSuccess] = useState('')

    const [showForm, setShowForm] = useState(false)

    const [editingWardId, setEditingWardId] = useState(null)

    const [saving, setSaving] = useState(false)


    const [formData, setFormData] = useState({

        wardNumber: '',

        wardName: '',

        description: '',

    })


    const loadWards = async () => {

        try {

            setError('')

            const response = await api.get('/wards')

            setWards(response.data)

        } catch (err) {

            setError(

                err.response?.data?.message ||

                t.unableToLoadWards

            )

        } finally {

            setLoading(false)

        }

    }


    useEffect(() => {

        let cancelled = false


        const fetchWards = async () => {

            try {

                const response = await api.get('/wards')


                if (!cancelled) {

                    setWards(response.data)

                }

            } catch (err) {

                if (!cancelled) {

                    setError(

                        err.response?.data?.message ||

                        t.unableToLoadWards

                    )

                }

            } finally {

                if (!cancelled) {

                    setLoading(false)

                }

            }

        }


        fetchWards()


        return () => {

            cancelled = true

        }

    }, [t.unableToLoadWards])


    const resetForm = () => {

        setFormData({

            wardNumber: '',

            wardName: '',

            description: '',

        })

        setEditingWardId(null)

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

            wardNumber: '',

            wardName: '',

            description: '',

        })

        setEditingWardId(null)

        setShowForm(true)

    }


    const handleEdit = (ward) => {

        setError('')

        setSuccess('')


        setFormData({

            wardNumber: ward.wardNumber?.toString() || '',

            wardName: ward.wardName || '',

            description: ward.description || '',

        })


        setEditingWardId(ward.wardId)

        setShowForm(true)

    }


    const handleSubmit = async (event) => {

        event.preventDefault()

        setError('')

        setSuccess('')


        const wardNumber = Number(formData.wardNumber)


        if (!Number.isInteger(wardNumber) || wardNumber <= 0) {

            setError(t.invalidWardNumber)

            return

        }


        setSaving(true)


        try {

            const payload = {

                wardNumber,

                wardName: formData.wardName.trim(),

                description: formData.description.trim(),

            }


            if (editingWardId) {

                await api.put(`/wards/${editingWardId}`, payload)

                setSuccess(t.wardUpdated)

            } else {

                await api.post('/wards', payload)

                setSuccess(t.wardAdded)

            }


            resetForm()

            await loadWards()

        } catch (err) {

            setError(

                err.response?.data?.message ||

                t.unableToSaveWard

            )

        } finally {

            setSaving(false)

        }

    }


	const handleStatusChange = async (ward) => {

	  setError('')

	  setSuccess('')


	  const newStatus = !ward.isActive


	  // Ask for confirmation before deactivating

	  if (!newStatus) {

	    const confirmed = window.confirm(

	      t.confirmDeactivateWard

	    )


	    if (!confirmed) {

	      return

	    }

	  }


	  try {

	    await api.patch(`/wards/${ward.wardId}/status`, null, {

	      params: { isActive: newStatus },

	    })


	    setSuccess(

	      newStatus

	        ? t.wardActivated

	        : t.wardDeactivated

	    )


	    await loadWards()

	  } catch (err) {

	    setError(

	      err.response?.data?.message ||

	      t.unableToUpdateWardStatus

	    )

	  }

	}


    const activeWards = wards.filter((ward) => ward.isActive).length


    return (

        <div className="ww-ward-page">

            <div className="ww-ward-heading">

                <div>

                    <span className="ww-ward-eyebrow">{t.locationManagement}</span>

                    <h1>{t.wardManagementTitle}</h1>

                    <p>{t.wardManagementDescription}</p>

                </div>


                <button className="ww-ward-add-btn" onClick={handleAdd}>

                    {t.addWard}

                </button>

            </div>


            <div className="ww-ward-stats">

                <div className="ww-ward-stat-card">

                    <span>{t.totalWardsCount}</span>

                    <strong>{wards.length}</strong>

                </div>


                <div className="ww-ward-stat-card">

                    <span>{t.activeWardsCount}</span>

                    <strong>{activeWards}</strong>

                </div>


                <div className="ww-ward-stat-card">

                    <span>{t.inactiveWardsCount}</span>

                    <strong>{wards.length - activeWards}</strong>

                </div>

            </div>


            {error && (

                <div className="ww-ward-alert error">{error}</div>

            )}


            {success && (

                <div className="ww-ward-alert success">{success}</div>

            )}


            {showForm && (

                <div className="ww-ward-form-card">

                    <div className="ww-ward-form-heading">

                        <div>

                            <h2>{editingWardId ? t.editWard : t.addNewWard}</h2>

                            <p>{t.wardFormDescription}</p>

                        </div>


                        <button

                            type="button"

                            className="ww-ward-close-btn"

                            onClick={resetForm}

                            aria-label={t.close}

                        >

                            ×

                        </button>

                    </div>


                    <form onSubmit={handleSubmit}>

                        <div className="ww-ward-form-grid">

                            <div className="ww-ward-field">

                                <label htmlFor="wardNumber">{t.wardNumberLabel} *</label>

                                <input

                                    id="wardNumber"

                                    name="wardNumber"

                                    type="number"

                                    min="1"

                                    step="1"

                                    value={formData.wardNumber}

                                    onChange={handleChange}

                                    placeholder={t.enterWardNumber}

                                    required

                                />

                            </div>


                            <div className="ww-ward-field">

                                <label htmlFor="wardName">{t.wardNameLabel} *</label>

                                <input

                                    id="wardName"

                                    name="wardName"

                                    type="text"

                                    value={formData.wardName}

                                    onChange={handleChange}

                                    placeholder={t.enterWardName}

                                    maxLength={100}

                                    required

                                />

                            </div>


                            <div className="ww-ward-field">

                                <label htmlFor="description">{t.wardDescriptionLabel}</label>

                                <textarea

                                    id="description"

                                    name="description"

                                    value={formData.description}

                                    onChange={handleChange}

                                    placeholder={t.enterWardDescription}

                                    rows="3"

                                />

                            </div>

                        </div>


                        <div className="ww-ward-form-actions">

                            <button

                                type="button"

                                className="ww-ward-cancel-btn"

                                onClick={resetForm}

                                disabled={saving}

                            >{t.cancel}</button>


                            <button

                                type="submit"

                                className="ww-ward-save-btn"

                                disabled={saving}

                            >

                                {saving ? t.saving : editingWardId ? t.updateWard : t.saveWard}

                            </button>

                        </div>

                    </form>

                </div>

            )}


            <div className="ww-ward-table-card">

                <div className="ww-ward-table-heading">

                    <div>

                        <h2>{t.allWards}</h2>

                        <p>{t.wardTableDescription}</p>

                    </div>


                    <span className="ww-ward-count">

                        {wards.length} {t.wardsCountLabel}

                    </span>

                </div>


                {loading ? (

                    <div className="ww-ward-loading">

                        <div className="spinner-border text-success"></div>

                        <p>{t.loadingWards}</p>

                    </div>

                ) : wards.length === 0 ? (

                    <div className="ww-ward-empty">

                        <h3>{t.noWardsFound}</h3>

                        <p>{t.addFirstWard}</p>

                    </div>

                ) : (

                    <div className="ww-ward-table-wrapper">

                        <table className="ww-ward-table">

                            <thead>

                                <tr>

                                    <th>{t.id}</th>

                                    <th>{t.wardNumberLabel}</th>

                                    <th>{t.wardNameLabel}</th>

                                    <th>{t.wardDescriptionLabel}</th>

                                    <th>{t.status}</th>

                                    <th>{t.actions}</th>

                                </tr>

                            </thead>


                            <tbody>

                                {wards.map((ward) => (

                                    <tr key={ward.wardId}>

                                        <td>#{ward.wardId}</td>

                                        <td>{t.wardNumberPrefix} {ward.wardNumber}</td>

                                        <td className="ww-ward-name">{ward.wardName}</td>

                                        <td>{ward.description || '—'}</td>


                                        <td>

                                            <span

                                                className={`ww-ward-status ${ward.isActive ? 'active' : 'inactive'

                                                    }`}

                                            >

                                                {ward.isActive ? t.active : t.inactive}

                                            </span>

                                        </td>


                                        <td>

                                            <div className="ww-ward-actions">

                                                <button

                                                    className="ww-ward-edit-btn"

                                                    onClick={() => handleEdit(ward)}

                                                >{t.edit}</button>


                                                <button

                                                    className={`ww-ward-status-btn ${ward.isActive ? 'deactivate' : 'activate'

                                                        }`}

                                                    onClick={() => handleStatusChange(ward)}

                                                >

                                                    {ward.isActive ? t.deactivate : t.activate}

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


export default WardManagement
