import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CalendarClock, Users, Scissors, UserSquare2, Settings, LogOut } from 'lucide-react';
import { cn } from '@/utils/cn.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import ThemeToggle from '@/components/ui/ThemeToggle.jsx';
import '@/styles/dashboard/dashboard-layout.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/appointments', label: 'Appointments', icon: CalendarClock, showPendingBadge: true },
  { to: '/dashboard/services', label: 'Services', icon: Scissors },
  { to: '/dashboard/staff', label: 'Staff', icon: UserSquare2 },
  { to: '/dashboard/clients', label: 'Clients', icon: Users },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

function DashboardLayout() {
  // pendingCount lives in AuthContext (not fetched here) so any page that
  // changes an appointment's status can call refreshPendingCount() and
  // have this dot update immediately, instead of waiting on a poll or a
  // full reload.
  const { profile, logout, pendingCount } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="dashboard">
      <aside className="dashboard__sidebar">
        <div className="dashboard__logo">
          <span className="dashboard__logo-mark" aria-hidden="true">B</span>
          BookSlot
        </div>

        <nav className="dashboard__nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end, showPendingBadge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn('dashboard__nav-link', isActive && 'dashboard__nav-link--active')}
            >
              <span className="dashboard__nav-icon">
                <Icon size={18} aria-hidden="true" />
                {showPendingBadge && pendingCount > 0 && (
                  <span className="dashboard__nav-badge" aria-label={`${pendingCount} pending appointments`} />
                )}
              </span>
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="dashboard__main">
        <header className="dashboard__topbar">
          <span className="dashboard__topbar-name">{profile?.business_name}</span>
          <div className="dashboard__topbar-actions">
            <ThemeToggle />
            <button className="dashboard__logout" onClick={handleLogout} type="button">
              <LogOut size={16} aria-hidden="true" />
              Log out
            </button>
          </div>
        </header>

        <main className="dashboard__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
