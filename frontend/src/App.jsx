
import { Routes, Route, Navigate } from 'react-router-dom'

import './styles/global/App.css'
import './styles/citizen/CitizenDashboard.css'
import './styles/citizen/CitizenSchedule.css'

import Home from './pages/Home'
import Login from './pages/Login'

import AdminLayout from './layouts/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AreaManagement from './pages/admin/AreaManagement'
import WardManagement from './pages/admin/WardManagement'
import DriverManagement from './pages/admin/DriverManagement'
import UserManagement from './pages/admin/UserManagement'
import RouteAssignment from './pages/admin/RouteAssignment'
import VehicleManagement from './pages/admin/VehicleManagement'
import ScheduleManagement from './pages/admin/ScheduleManagement'

import DriverLayout from './layouts/DriverLayout'
import DriverDashboard from './pages/driver/DriverDashboard'
import AssignedRuns from './pages/driver/AssignedRuns'
import DriverProfile from './pages/driver/DriverProfile'
import CitizenComplaints from './pages/citizen/CitizenComplaints'
import CitizenProfile from './pages/citizen/CitizenProfile'
import CitizenRegistration from './pages/citizen/CitizenRegistration'

import CitizenLayout from './layouts/CitizenLayout'
import CitizenDashboard from './pages/citizen/CitizenDashboard'
import CitizenSchedule from './pages/citizen/CitizenSchedule'
import CitizenTracking from './pages/citizen/CitizenTracking'

import ProtectedRoute from './components/ProtectedRoute'
import { LanguageProvider } from './context/LanguageProvider'


function App() {
    return (
        <LanguageProvider>
            <Routes>

                {/* Homepage */}
                <Route path="/" element={<Home />} />

                {/* Login pages */}
                <Route path="/login" element={<Login />} />
                <Route path="/login/admin" element={<Login />} />
                <Route path="/login/driver" element={<Login />} />
                <Route path="/login/citizen" element={<Login />} />
                <Route path="/register/citizen" element={<CitizenRegistration />} />

                {/* Admin Portal */}
                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute allowedRole="ADMIN">
                            <AdminLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route path="dashboard" element={<AdminDashboard />} />
                    <Route path="areas" element={<AreaManagement />} />
                    <Route path="wards" element={<WardManagement />} />
                    <Route path="route-assignments" element={<RouteAssignment />} />
                    <Route path="drivers" element={<DriverManagement />} />
                    <Route path="vehicles" element={<VehicleManagement />} />
                    <Route path="schedules" element={<ScheduleManagement />} />
                    <Route path="users" element={<UserManagement />} />
                </Route>

                {/* Driver Portal */}
                <Route
                    path="/driver"
                    element={
                        <ProtectedRoute allowedRole="DRIVER">
                            <DriverLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<Navigate to="dashboard" replace />} />
                    <Route path="dashboard" element={<DriverDashboard />} />
                    <Route path="assigned-runs" element={<AssignedRuns />} />
                    <Route path="profile" element={<DriverProfile />} />
                </Route>

                {/* Citizen Portal */}
                <Route
                    path="/citizen"
                    element={
                        <ProtectedRoute allowedRole="CITIZEN">
                            <CitizenLayout />
                        </ProtectedRoute>
                    }
                >
                    <Route
                        index
                        element={<Navigate to="dashboard" replace />}
                    />

                    <Route
                        path="dashboard"
                        element={<CitizenDashboard />}
                    />

                    <Route
                        path="schedule"
                        element={<CitizenSchedule />}
                    />

                    <Route path="tracking" element={<CitizenTracking />} />

                    <Route path="complaints" element={<CitizenComplaints />} />

                    <Route
                        path="profile"
                        element={<CitizenProfile />}
                    />
                </Route>

                {/* Unknown URLs */}
                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>
        </LanguageProvider>
    )
}

export default App
