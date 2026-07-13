import { useEffect, useState } from 'react';
import { supabase } from '@/services/supabase/client.js';
import Badge from '@/components/ui/Badge.jsx';
import '@/styles/dashboard/dashboard-shared.css';

const STATUS_VARIANT = {
  PENDING: 'warning',
  SCHEDULED: 'primary',
  CANCELLED: 'danger',
};

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfToday() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d;
}

async function loadOverview() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();

  const [clientsRes, appointmentsThisMonthRes, reviewsRes, todayRes] = await Promise.all([
    supabase.from('clients').select('*', { count: 'exact', head: true }),
    supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .gte('start_time', monthStart)
      .lt('start_time', monthEnd),
    supabase.from('reviews').select('rating'),
    supabase
      .from('appointments')
      .select('*, client:clients(id,name,phone), service:services(id,name), staff:barbers(id,name)')
      .gte('start_time', startOfToday().toISOString())
      .lte('start_time', endOfToday().toISOString())
      .order('start_time', { ascending: true }),
  ]);

  const ratings = reviewsRes.data ?? [];
  const averageRating = ratings.length
    ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
    : null;

  return {
    totalClients: clientsRes.count ?? 0,
    appointmentsThisMonth: appointmentsThisMonthRes.count ?? 0,
    averageRating,
    todayAppointments: todayRes.data ?? [],
  };
}

function OverviewPage() {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    loadOverview()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <title>Overview — Dashboard</title>

      <div className="page-header">
        <h1 className="page-header__title">Overview</h1>
        <p className="page-header__subtitle">Your business at a glance.</p>
      </div>

      {!isLoading && data && (
        <>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-card__label">Total Clients</div>
              <div className="stat-card__value">{data.totalClients}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Appointments This Month</div>
              <div className="stat-card__value">{data.appointmentsThisMonth}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Avg. Satisfaction</div>
              <div className="stat-card__value">
                {data.averageRating ? `${data.averageRating.toFixed(1)}★` : '—'}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Today's Appointments</div>
              <div className="stat-card__value">{data.todayAppointments.length}</div>
            </div>
          </div>

          <div className="panel">
            <h2 className="panel__title">Today's Schedule</h2>
            {data.todayAppointments.length === 0 ? (
              <div className="empty-state">No appointments scheduled for today.</div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Client</th>
                    <th>Phone</th>
                    <th>Service</th>
                    <th>Staff</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.todayAppointments.map((appt) => (
                    <tr key={appt.id}>
                      <td>{formatTime(appt.start_time)}</td>
                      <td>{appt.client.name}</td>
                      <td>{appt.client.phone || '—'}</td>
                      <td>{appt.service.name}</td>
                      <td>{appt.staff?.name ?? '—'}</td>
                      <td>
                        <Badge variant={STATUS_VARIANT[appt.status]}>{appt.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default OverviewPage;
