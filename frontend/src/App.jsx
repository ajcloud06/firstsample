import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import ClientProtectedRoute from './components/routing/ClientProtectedRoute.jsx';

// Routes are lazy-loaded so each page (and its dependencies) ships as its
// own chunk instead of one monolithic bundle — see the Vite build warning
// this was introduced to fix.
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage.jsx'));
const DashboardLayout = lazy(() => import('./layouts/DashboardLayout.jsx'));
const OverviewPage = lazy(() => import('./pages/dashboard/OverviewPage.jsx'));
const AppointmentsPage = lazy(() => import('./pages/dashboard/AppointmentsPage.jsx'));
const ServicesPage = lazy(() => import('./pages/dashboard/ServicesPage.jsx'));
const StaffPage = lazy(() => import('./pages/dashboard/StaffPage.jsx'));
const ClientsPage = lazy(() => import('./pages/dashboard/ClientsPage.jsx'));
const SettingsPage = lazy(() => import('./pages/dashboard/SettingsPage.jsx'));
const ClientLoginPage = lazy(() => import('./pages/client-auth/ClientLoginPage.jsx'));
const ClientRegisterPage = lazy(() => import('./pages/client-auth/ClientRegisterPage.jsx'));
const CompleteProfilePage = lazy(() => import('./pages/client-auth/CompleteProfilePage.jsx'));
const ClientHomePage = lazy(() => import('./pages/client/ClientHomePage.jsx'));
const BarberDirectoryPage = lazy(() => import('./pages/client/BarberDirectoryPage.jsx'));
const BarberDetailPage = lazy(() => import('./pages/client/BarberDetailPage.jsx'));

/**
 * App — top-level route definitions.
 *
 * Keeping routing centralized here (rather than scattering <Link> targets
 * without a matching <Route>) makes it obvious what pages exist at any
 * point in the project.
 *
 * Two separate, parallel auth systems live side by side: the /dashboard
 * branch is gated by ProtectedRoute (barber session, see AuthContext), and
 * the /client branch is gated by ClientProtectedRoute (client session, see
 * ClientAuthContext) — a barber and a client are different identities even
 * though both are Supabase Auth users under the hood.
 */
function App() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="appointments" element={<AppointmentsPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="staff" element={<StaffPage />} />
            <Route path="clients" element={<ClientsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="/client/login" element={<ClientLoginPage />} />
        <Route path="/client/register" element={<ClientRegisterPage />} />

        {/* Public — browsing shops and picking a barber/service/date/time never
            requires a session. Login is only enforced inside BarberDetailPage,
            right at the moment of actually confirming a booking. */}
        <Route path="/client/barbers" element={<BarberDirectoryPage />} />
        <Route path="/client/barbers/:id" element={<BarberDetailPage />} />

        <Route element={<ClientProtectedRoute requirePhone={false} />}>
          <Route path="/client/complete-profile" element={<CompleteProfilePage />} />
        </Route>

        <Route element={<ClientProtectedRoute />}>
          <Route path="/client/home" element={<ClientHomePage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
