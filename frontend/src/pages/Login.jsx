
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { useLanguage } from '../context/useLanguage'
import { translations } from '../i18n/translations'

function Login() {
    const [email, setEmail] = useState('')
    const [phone, setPhone] = useState('')
    const [password, setPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [rememberMe, setRememberMe] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const { login } = useAuth()
    const { language } = useLanguage()
    const t = translations[language] || translations.en

    const navigate = useNavigate()
    const location = useLocation()

    const currentPath = location.pathname

    const isAdminLogin = currentPath === '/login/admin'
    const isDriverLogin = currentPath === '/login/driver'
    const isCitizenLogin = currentPath === '/login/citizen'

    const usesPhoneLogin = isDriverLogin || isCitizenLogin
    const showRememberMe = isDriverLogin || isCitizenLogin

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError('')
        setLoading(true)

        try {
            const identifier = usesPhoneLogin ? phone : email

            const loginData = await login(
                identifier,
                password,
                showRememberMe ? rememberMe : false,
                usesPhoneLogin ? 'phone' : 'email'
            )

            if (isAdminLogin && loginData.role !== 'ADMIN') {
                throw new Error('Please use the correct login portal.')
            }

            if (isDriverLogin && loginData.role !== 'DRIVER') {
                throw new Error('Please use the Driver login portal.')
            }

            if (isCitizenLogin && loginData.role !== 'CITIZEN') {
                throw new Error('Please use the Citizen login portal.')
            }

            if (loginData.role === 'ADMIN') {
                navigate('/admin/dashboard')
            } else if (loginData.role === 'DRIVER') {
                navigate('/driver/dashboard')
            } else if (loginData.role === 'CITIZEN') {
                navigate('/citizen/dashboard')
            } else {
                setError(t.unknownRole)
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                t.loginError
            )
        } finally {
            setLoading(false)
        }
    }

    const portalTitle = isAdminLogin
        ? 'Admin Login'
        : isDriverLogin
            ? 'Driver Login'
            : isCitizenLogin
                ? 'Citizen Login'
                : t.welcomeBack

    return (
        <div className="container min-vh-100 d-flex align-items-center justify-content-center">
            <div
                className="card shadow border-0 p-4"
                style={{ width: '100%', maxWidth: '430px' }}
            >
                <div className="text-center mb-4">
                    <h1 className="text-success fw-bold">WasteWise</h1>

                    <p className="text-muted">
                        {t.loginSubtitle}
                    </p>

                    <h4 className="mt-4">
                        {portalTitle}
                    </h4>

                    <p className="text-muted">
                        {t.signInContinue}
                    </p>
                </div>

                {isCitizenLogin && location.state?.registrationSuccess && (
                    <div className="alert alert-success">
                        Your account has been created successfully.
                        Please log in using your registered phone number.
                    </div>
                )}

                <form onSubmit={handleSubmit} autoComplete="off">

                    <div className="mb-3">
                        <label className="form-label">
                            {usesPhoneLogin
                                ? (t.phoneNumber || 'Phone Number')
                                : t.emailAddress}
                        </label>

                        <input
                            type={usesPhoneLogin ? 'tel' : 'email'}
                            inputMode={usesPhoneLogin ? 'numeric' : 'email'}
                            className="form-control"
                            placeholder={usesPhoneLogin
                                ? (t.enterPhoneNumber || 'Enter registered phone number')
                                : t.enterEmail}
                            value={usesPhoneLogin ? phone : email}
                            onChange={(event) => {
                                if (usesPhoneLogin) {
                                    setPhone(event.target.value)
                                } else {
                                    setEmail(event.target.value)
                                }
                            }}
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck="false"
                            maxLength={usesPhoneLogin ? 15 : 150}
                            pattern={usesPhoneLogin ? '[0-9]{10,15}' : undefined}
                            required
                        />
                    </div>

                    <div className="mb-3">
                        <label className="form-label">
                            {t.password}
                        </label>

                        <div className="input-group">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                className="form-control"
                                placeholder={t.enterPassword}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? t.hide : t.show}
                            </button>
                        </div>
                    </div>

                    {showRememberMe && (
                        <div className="form-check mb-3">
                            <input
                                type="checkbox"
                                id="rememberMe"
                                checked={rememberMe}
                                onChange={(event) =>
                                    setRememberMe(event.target.checked)
                                }
                                style={{
                                    appearance: 'auto',
                                    WebkitAppearance: 'checkbox',
                                    width: '18px',
                                    height: '18px',
                                    opacity: 1,
                                    display: 'inline-block',
                                    marginRight: '8px',
                                    cursor: 'pointer'
                                }}
                            />

                            <label
                                className="form-check-label"
                                htmlFor="rememberMe"
                            >
                                {t.rememberMe}
                            </label>
                        </div>
                    )}

                    {error && (
                        <div className="alert alert-danger">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-success w-100 mt-3"
                        disabled={loading}
                    >
                        {loading ? t.signingIn : t.login}
                    </button>

                </form>

                {isCitizenLogin && (
                    <div className="text-center mt-4">
                        <span className="text-muted">
                            Don't have a citizen account?
                        </span>
                        <br />
                        <Link
                            to="/register/citizen"
                            className="text-success fw-bold text-decoration-none"
                        >
                            Create New Account
                        </Link>
                    </div>
                )}

                <div className="text-center mt-3">
                    <Link
                        to="/"
                        className="text-muted text-decoration-none small"
                    >
                        Back to Home
                    </Link>
                </div>

            </div>
        </div>
    )
}

export default Login
