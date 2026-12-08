
import { useCallback, useEffect, useRef, useState } from 'react'

import { AuthContext } from './AuthContext'

import api from '../services/api'

const RENEWAL_INTERVAL = 10 * 60 * 1000

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null)

  const [accessToken, setAccessToken] = useState(null)

  const [isInitializing, setIsInitializing] = useState(true)

  const initializationStarted = useRef(false)

  const renewalTimer = useRef(null)

  const renewing = useRef(false)

  // Clear the existing renewal timer.
  const clearRenewalTimer = useCallback(() => {

    if (renewalTimer.current) {

      clearTimeout(renewalTimer.current)

      renewalTimer.current = null

    }

  }, [])

  // Clear the current user session.
  const clearSession = useCallback(() => {

    clearRenewalTimer()

    setUser(null)

    setAccessToken(null)

    delete api.defaults.headers.common.Authorization

  }, [clearRenewalTimer])

  // Schedule automatic access-token renewal.
  const scheduleRenewal = useCallback(() => {

    clearRenewalTimer()

    const renewSession = async () => {

      if (renewing.current) {

        renewalTimer.current = setTimeout(
          renewSession,
          RENEWAL_INTERVAL
        )

        return

      }

      renewing.current = true

      try {

        const response = await api.post('/auth/renew')

        const newAccessToken = response.data.accessToken

        api.defaults.headers.common.Authorization =
          `Bearer ${newAccessToken}`

        setAccessToken(newAccessToken)

      } catch (error) {

        console.error('Session renewal failed:', error)

        clearSession()

      } finally {

        renewing.current = false

        // Schedule another renewal only if the session is still active.
        if (api.defaults.headers.common.Authorization) {

          renewalTimer.current = setTimeout(
            renewSession,
            RENEWAL_INTERVAL
          )

        }

      }

    }

    renewalTimer.current = setTimeout(
      renewSession,
      RENEWAL_INTERVAL
    )

  }, [clearRenewalTimer, clearSession])

  // Restore an existing session when the application starts.
  useEffect(() => {

    if (initializationStarted.current) return

    initializationStarted.current = true

    const restoreSession = async () => {

      try {

        const refreshResponse = await api.post('/auth/refresh')

        const newAccessToken = refreshResponse.data.accessToken

        api.defaults.headers.common.Authorization =
          `Bearer ${newAccessToken}`

        setAccessToken(newAccessToken)

        const profileResponse = await api.get('/users/me')

        const profile = profileResponse.data

        setUser({

          userId: profile.userId,

          fullName: profile.fullName,

          email: profile.email,

          role: profile.role,

        })

        scheduleRenewal()

      } catch {

        clearSession()

      } finally {

        setIsInitializing(false)

      }

    }

    restoreSession()

    return () => {

      clearRenewalTimer()

    }

  }, [clearRenewalTimer, clearSession, scheduleRenewal])

  // Admin uses email.
  // Driver and Citizen use their registered phone number.

  const login = async (

    identifier,

    password,

    rememberMe = false,

    loginMethod = 'email'

  ) => {

    const loginPayload = {

      password,

      rememberMe,

    }

    if (loginMethod === 'phone') {

      loginPayload.phone = identifier.trim()

    } else {

      loginPayload.email = identifier.trim().toLowerCase()

    }

    const response = await api.post(
      '/auth/login',
      loginPayload
    )

    const loginData = response.data

    clearRenewalTimer()

    setUser({

      userId: loginData.userId,

      fullName: loginData.fullName,

      email: loginData.email,

      role: loginData.role,

    })

    setAccessToken(loginData.accessToken)

    api.defaults.headers.common.Authorization =
      `Bearer ${loginData.accessToken}`

    scheduleRenewal()

    return loginData

  }

  // Logout the current user.
  const logout = async () => {

    try {

      await api.post('/auth/logout')

    } finally {

      clearSession()

    }

  }

  return (

    <AuthContext.Provider

      value={{
        user,
        accessToken,
        isInitializing,
        login,
        logout,
      }}

    >

      {children}

    </AuthContext.Provider>

  )

}
