import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/services/supabase/client.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Button from '@/components/ui/Button.jsx';
import Badge from '@/components/ui/Badge.jsx';
import '@/styles/dashboard/dashboard-shared.css';
import '@/styles/auth/auth.css';

const APPOINTMENT_SELECT =
  '*, client:clients(id,name,phone), service:services(id,name,duration_minutes,price), staff:barbers(id,name)';

const STATUS_VARIANT = {
  PENDING: 'warning',
  SCHEDULED: 'primary',
  CANCELLED: 'danger',
};

const INITIAL_FORM = { clientName: '', clientPhone: '', serviceId: '', staffId: '', startTime: '' };

function formatDateTime(iso) {
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function AppointmentsPage() {
  const { profile, refreshPendingCount } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [services, setServices] = useState([]);
  const [staff, setStaff] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [form, setForm] = useState(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function loadAll() {
    const [appointmentsRes, servicesRes, staffRes] = await Promise.all([
      supabase.from('appointments').select(APPOINTMENT_SELECT).order('start_time', { ascending: true }),
      supabase.from('services').select('*').eq('active', true),
      supabase.from('barbers').select('*').eq('active', true).order('name'),
    ]);
    if (appointmentsRes.error) throw appointmentsRes.error;
    if (servicesRes.error) throw servicesRes.error;
    if (staffRes.error) throw staffRes.error;
    setAppointments(appointmentsRes.data);
    setServices(servicesRes.data);
    setStaff(staffRes.data);
  }

  useEffect(() => {
    loadAll().finally(() => setIsLoading(false));
  }, []);

  async function handleCreateAppointment(event) {
    event.preventDefault();
    setError('');
    if (staff.length > 0 && !form.staffId) {
      setError('Pick which staff member this booking is with.');
      return;
    }
    setIsSubmitting(true);
    try {
      const service = services.find((s) => s.id === form.serviceId);
      const startTime = new Date(form.startTime);
      const endTime = new Date(startTime.getTime() + service.duration_minutes * 60_000);

      // Find-or-create this client's roster row by phone, scoped to this
      // shop — reuses a repeat client's existing row (name left as-is, so a
      // typo or a stand-in typing a different name this time doesn't
      // clobber it) instead of creating a duplicate every time they're
      // booked manually. Not .maybeSingle(): legacy rows have no uniqueness
      // guarantee on phone, so a second match must not throw.
      const phone = form.clientPhone.trim();
      const { data: matches, error: matchError } = await supabase
        .from('clients')
        .select('id')
        .eq('barber_profile_id', profile.id)
        .eq('phone', phone)
        .limit(1);
      if (matchError) throw matchError;

      let clientId = matches?.[0]?.id;
      if (!clientId) {
        const { data: created, error: createError } = await supabase
          .from('clients')
          .insert({ barber_profile_id: profile.id, name: form.clientName.trim(), phone })
          .select('id')
          .single();
        if (createError) throw createError;
        clientId = created.id;
      }

      const { error } = await supabase.from('appointments').insert({
        barber_profile_id: profile.id,
        barber_id: staff.length > 0 ? form.staffId : null,
        client_id: clientId,
        service_id: form.serviceId,
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        // A barber booking a client directly is already a trusted action —
        // skip the confirm step client-initiated bookings require.
        status: 'SCHEDULED',
      });
      if (error) throw error;

      setForm(INITIAL_FORM);
      const { data } = await supabase
        .from('appointments')
        .select(APPOINTMENT_SELECT)
        .order('start_time', { ascending: true });
      setAppointments(data);
    } catch {
      setError('Could not create the appointment. Check the details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function updateStatus(id, status) {
    const { data, error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', id)
      .select(APPOINTMENT_SELECT)
      .single();
    if (error) return;
    setAppointments((current) => current.map((a) => (a.id === id ? data : a)));
    // Confirm/Decline both move an appointment off PENDING — refresh the
    // nav dot immediately rather than waiting on its poll.
    refreshPendingCount();
  }

  const canBook = services.length > 0;

  return (
    <div>
      <title>Appointments — Dashboard</title>

      <div className="page-header">
        <h1 className="page-header__title">Appointments</h1>
        <p className="page-header__subtitle">Book and manage your schedule.</p>
      </div>

      <div className="panel">
        <h2 className="panel__title">New Appointment</h2>
        {!isLoading && !canBook && (
          <p className="empty-state">
            Add at least one active service (<Link to="/dashboard/services">add one here</Link>) before booking.
          </p>
        )}
        {canBook && (
          <form className="inline-form" onSubmit={handleCreateAppointment}>
            <div className="form-field">
              <label className="form-label" htmlFor="appt-client">Client name</label>
              <input
                id="appt-client"
                className="form-input"
                value={form.clientName}
                onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
                autoComplete="off"
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="appt-phone">Phone number</label>
              <input
                id="appt-phone"
                type="tel"
                className="form-input"
                value={form.clientPhone}
                onChange={(e) => setForm((f) => ({ ...f, clientPhone: e.target.value }))}
                autoComplete="off"
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="appt-service">Service</label>
              <select
                id="appt-service"
                className="form-input"
                value={form.serviceId}
                onChange={(e) => setForm((f) => ({ ...f, serviceId: e.target.value }))}
                required
              >
                <option value="" disabled>Select a service</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} — {s.duration_minutes} min — ${Number(s.price).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>
            {staff.length > 0 && (
              <div className="form-field">
                <label className="form-label" htmlFor="appt-staff">Staff</label>
                <select
                  id="appt-staff"
                  className="form-input"
                  value={form.staffId}
                  onChange={(e) => setForm((f) => ({ ...f, staffId: e.target.value }))}
                  required
                >
                  <option value="" disabled>Select a staff member</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="form-field">
              <label className="form-label" htmlFor="appt-start">Date & Time</label>
              <input
                id="appt-start"
                type="datetime-local"
                className="form-input"
                value={form.startTime}
                onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                required
              />
            </div>
            <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
              {isSubmitting ? 'Booking…' : 'Book Appointment'}
            </Button>
          </form>
        )}
        {error && <div className="auth-form__error" style={{ marginTop: '1rem' }}>{error}</div>}
      </div>

      <div className="panel">
        <h2 className="panel__title">All Appointments</h2>
        {!isLoading && appointments.length === 0 && (
          <div className="empty-state">No appointments yet.</div>
        )}
        {appointments.length > 0 && (
          <table className="dash-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Client</th>
                <th>Phone</th>
                <th>Service</th>
                {staff.length > 0 && <th>Staff</th>}
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => (
                <tr key={appt.id}>
                  <td>{formatDateTime(appt.start_time)}</td>
                  <td>{appt.client.name}</td>
                  <td>{appt.client.phone || '—'}</td>
                  <td>{appt.service.name}</td>
                  {staff.length > 0 && <td>{appt.staff?.name ?? '—'}</td>}
                  <td>
                    <Badge variant={STATUS_VARIANT[appt.status]}>{appt.status}</Badge>
                  </td>
                  <td className="dash-table__actions">
                    {appt.status === 'PENDING' && (
                      <>
                        <button
                          className="icon-btn"
                          type="button"
                          onClick={() => updateStatus(appt.id, 'SCHEDULED')}
                        >
                          Confirm
                        </button>
                        <button
                          className="icon-btn"
                          type="button"
                          onClick={() => updateStatus(appt.id, 'CANCELLED')}
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {appt.status === 'SCHEDULED' && (
                      <button
                        className="icon-btn"
                        type="button"
                        onClick={() => updateStatus(appt.id, 'CANCELLED')}
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default AppointmentsPage;
