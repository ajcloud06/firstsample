import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, Search, LogOut } from 'lucide-react';
import { supabase } from '@/services/supabase/client.js';
import { cn } from '@/utils/cn.js';
import Card from '@/components/ui/Card.jsx';
import Button from '@/components/ui/Button.jsx';
import Badge from '@/components/ui/Badge.jsx';
import Calendar from '@/components/ui/Calendar.jsx';
import Toast from '@/components/ui/Toast.jsx';
import { useClientAuth } from '@/contexts/ClientAuthContext.jsx';
import { describeAppointmentError } from '@/utils/appointmentValidation.js';
import {
  getCandidateById,
  loadCandidateAppointments,
  loadClosures,
  getFreeSlotsForDayAnyCandidate,
  findNearestAvailable,
  isDateClosedForCandidates,
  candidateKey,
} from '@/utils/availability.js';
import '@/styles/auth/auth.css';
import '@/styles/dashboard/dashboard-shared.css';
import '@/styles/client/barber-directory.css';
import '@/styles/client/client-home.css';

const APPOINTMENT_SELECT = `
  *,
  barber:barber_profiles(business_name, open_time, close_time),
  service:services(name, duration_minutes),
  staff:barbers(name)
`;

const STATUS_VARIANT = {
  PENDING: 'warning',
  SCHEDULED: 'primary',
  CANCELLED: 'danger',
};

function formatDateTime(iso) {
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatSlotTime(date) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatSlotDate(date) {
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

function ClientHomePage() {
  const { clientProfile, logout } = useClientAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [appointments, setAppointments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [reschedulingId, setReschedulingId] = useState(null);
  const [rescheduleCandidate, setRescheduleCandidate] = useState(null);
  const [rescheduleAppointments, setRescheduleAppointments] = useState([]);
  const [rescheduleClosures, setRescheduleClosures] = useState([]);
  const [rescheduleDate, setRescheduleDate] = useState(null);
  const [rescheduleSlot, setRescheduleSlot] = useState(null);
  const [rescheduleShowCalendar, setRescheduleShowCalendar] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');
  const [isLoadingReschedule, setIsLoadingReschedule] = useState(false);
  const [isConfirmingReschedule, setIsConfirmingReschedule] = useState(false);

  async function loadAppointments() {
    const { data } = await supabase
      .from('appointments')
      .select(APPOINTMENT_SELECT)
      .order('start_time', { ascending: true });
    setAppointments(data ?? []);
  }

  useEffect(() => {
    loadAppointments().finally(() => setIsLoading(false));
  }, []);

  // Shows the booking-flow confirmation once, then clears it from history
  // state so a browser back/forward doesn't replay it.
  useEffect(() => {
    if (!location.state?.justBooked) return;
    setToast({
      variant: 'success',
      message:
        location.state.status === 'SCHEDULED'
          ? 'Booked!'
          : 'Booking requested — the barber will confirm shortly.',
    });
    navigate(location.pathname, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { upcoming, past } = useMemo(() => {
    const now = Date.now();
    const upcomingList = [];
    const pastList = [];
    for (const appt of appointments) {
      const isUpcoming =
        (appt.status === 'PENDING' || appt.status === 'SCHEDULED') &&
        new Date(appt.start_time).getTime() >= now;
      (isUpcoming ? upcomingList : pastList).push(appt);
    }
    upcomingList.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
    pastList.sort((a, b) => new Date(b.start_time) - new Date(a.start_time));
    return { upcoming: upcomingList, past: pastList };
  }, [appointments]);

  const reschedulingAppointment = appointments.find((a) => a.id === reschedulingId);
  const rescheduleAppointmentsByCandidate = useMemo(() => {
    if (!rescheduleCandidate) return new Map();
    return new Map([[candidateKey(rescheduleCandidate), rescheduleAppointments]]);
  }, [rescheduleCandidate, rescheduleAppointments]);

  const rescheduleTimeSlots = useMemo(() => {
    if (!rescheduleDate || !rescheduleCandidate || !reschedulingAppointment) return [];
    return getFreeSlotsForDayAnyCandidate(
      [rescheduleCandidate],
      rescheduleDate,
      reschedulingAppointment.service.duration_minutes,
      rescheduleAppointmentsByCandidate,
      rescheduleClosures
    );
  }, [rescheduleDate, rescheduleCandidate, rescheduleAppointmentsByCandidate, reschedulingAppointment, rescheduleClosures]);

  async function handleLogout() {
    await logout();
    navigate('/client/login');
  }

  async function cancelAppointment(id) {
    const { data, error } = await supabase
      .from('appointments')
      .update({ status: 'CANCELLED' })
      .eq('id', id)
      .select(APPOINTMENT_SELECT)
      .single();
    if (error) return;
    setAppointments((current) => current.map((a) => (a.id === id ? data : a)));
  }

  async function startReschedule(appt) {
    setReschedulingId(appt.id);
    setRescheduleDate(null);
    setRescheduleSlot(null);
    setRescheduleShowCalendar(false);
    setRescheduleError('');
    setIsLoadingReschedule(true);
    try {
      const candidate = await getCandidateById(appt.barber_profile_id, appt.barber_id);
      const [candidateAppointments, closureList] = await Promise.all([
        loadCandidateAppointments(appt.barber_profile_id, candidate, appt.id),
        loadClosures(appt.barber_profile_id),
      ]);
      setRescheduleCandidate(candidate);
      setRescheduleAppointments(candidateAppointments);
      setRescheduleClosures(closureList);
    } finally {
      setIsLoadingReschedule(false);
    }
  }

  function cancelReschedule() {
    setReschedulingId(null);
    setRescheduleCandidate(null);
    setRescheduleAppointments([]);
    setRescheduleClosures([]);
    setRescheduleDate(null);
    setRescheduleSlot(null);
    setRescheduleShowCalendar(false);
    setRescheduleError('');
  }

  function handleRescheduleNearestAvailable() {
    setRescheduleError('');
    const result = findNearestAvailable(
      [rescheduleCandidate],
      reschedulingAppointment.service.duration_minutes,
      rescheduleAppointmentsByCandidate,
      rescheduleClosures
    );
    if (!result) {
      setRescheduleError('No availability in the next two weeks — try picking a specific date.');
      return;
    }
    setRescheduleShowCalendar(false);
    setRescheduleDate(result.date);
    setRescheduleSlot(result.slot);
  }

  function handleReschedulePickDate(date) {
    setRescheduleDate(date);
    setRescheduleSlot(null);
  }

  async function confirmReschedule() {
    setRescheduleError('');
    if (!rescheduleSlot) {
      setRescheduleError('Pick a time.');
      return;
    }
    const start = rescheduleSlot;
    const end = new Date(start.getTime() + reschedulingAppointment.service.duration_minutes * 60_000);

    setIsConfirmingReschedule(true);
    try {
      const { data, error } = await supabase
        .from('appointments')
        .update({ start_time: start.toISOString(), end_time: end.toISOString(), status: 'PENDING' })
        .eq('id', reschedulingId)
        .select(APPOINTMENT_SELECT)
        .single();

      if (error) {
        setRescheduleError(describeAppointmentError(error));
        return;
      }

      setAppointments((current) => current.map((a) => (a.id === reschedulingId ? data : a)));
      cancelReschedule();
    } finally {
      setIsConfirmingReschedule(false);
    }
  }

  function AppointmentCard({ appt, showActions }) {
    return (
      <Card className="appt-card">
        <div className="appt-card__main">
          <div className="appt-card__service">{appt.service.name}</div>
          <div className="appt-card__meta">
            {appt.barber.business_name}
            {appt.staff?.name && <span className="appt-card__staff"> · {appt.staff.name}</span>}
          </div>
          <div className="appt-card__meta">{formatDateTime(appt.start_time)}</div>
        </div>
        <div className="appt-card__side">
          <Badge variant={STATUS_VARIANT[appt.status]}>{appt.status}</Badge>
          {showActions && (
            <div className="appt-card__actions">
              <button
                className="icon-btn"
                type="button"
                onClick={() => (reschedulingId === appt.id ? cancelReschedule() : startReschedule(appt))}
              >
                {reschedulingId === appt.id ? 'Close' : 'Reschedule'}
              </button>
              <button className="icon-btn" type="button" onClick={() => cancelAppointment(appt.id)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </Card>
    );
  }

  return (
    <div className="barber-directory">
      <title>My Account — BookSlot</title>

      {toast && <Toast message={toast.message} onClose={() => setToast(null)} />}

      <nav className="client-home__nav" aria-label="Account navigation">
        <Link to="/" className="client-home__nav-brand">
          <Home size={16} aria-hidden="true" />
          Home
        </Link>
        <div className="client-home__nav-actions">
          <Link to="/client/barbers" className="client-home__nav-link">
            <Search size={16} aria-hidden="true" />
            Find a Barber
          </Link>
          <button type="button" className="client-home__nav-link" onClick={handleLogout}>
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </div>
      </nav>

      <Card className="auth-card" style={{ marginBottom: 'var(--space-lg)' }}>
        <h1 className="auth-card__title">Welcome, {clientProfile?.name}</h1>
        <p className="auth-card__subtitle">Phone on file: {clientProfile?.phone}</p>

        <Link
          to="/client/barbers"
          className="btn btn-primary btn-lg"
          style={{ width: '100%', textAlign: 'center' }}
        >
          Book an Appointment
        </Link>
      </Card>

      <div className="panel">
        <h2 className="panel__title">Upcoming Appointments</h2>
        {!isLoading && upcoming.length === 0 && (
          <p className="empty-state">
            No upcoming appointments — <Link to="/client/barbers">find a barber</Link> to book one.
          </p>
        )}
        <div className="appt-list">
          {upcoming.map((appt) => (
            <div key={appt.id}>
              <AppointmentCard appt={appt} showActions />
              {reschedulingId === appt.id && (
                <Card className="appt-reschedule">
                  {isLoadingReschedule ? (
                    <p className="empty-state">Loading availability…</p>
                  ) : (
                    <>
                      <div className="date-options">
                        <Card
                          interactive
                          role="button"
                          tabIndex={0}
                          className="card-selectable"
                          onClick={handleRescheduleNearestAvailable}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleRescheduleNearestAvailable();
                            }
                          }}
                        >
                          <div className="date-option__title">Nearest available</div>
                          <p className="date-option__subtitle">Jump to the soonest open time slot.</p>
                        </Card>
                        <Card
                          interactive
                          role="button"
                          tabIndex={0}
                          className={cn('card-selectable', rescheduleShowCalendar && 'card--selected')}
                          onClick={() => setRescheduleShowCalendar((v) => !v)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setRescheduleShowCalendar((v) => !v);
                            }
                          }}
                        >
                          <div className="date-option__title">Choose your date</div>
                          <p className="date-option__subtitle">Browse a full calendar.</p>
                        </Card>
                      </div>

                      {rescheduleError && <div className="auth-form__error">{rescheduleError}</div>}

                      {rescheduleShowCalendar && (
                        <div style={{ margin: 'var(--space-sm) 0' }}>
                          <Calendar
                            value={rescheduleDate}
                            onChange={handleReschedulePickDate}
                            isDateUnavailable={(date) =>
                              rescheduleCandidate
                                ? isDateClosedForCandidates([rescheduleCandidate], date, rescheduleClosures)
                                : false
                            }
                          />
                        </div>
                      )}

                      {rescheduleDate && (
                        <div style={{ marginTop: 'var(--space-sm)' }}>
                          <p className="date-option__subtitle" style={{ marginBottom: '0.75rem' }}>
                            {formatSlotDate(rescheduleDate)}
                          </p>
                          {rescheduleTimeSlots.length === 0 ? (
                            <p className="empty-state">No times available this day.</p>
                          ) : (
                            <div className="time-slot-grid">
                              {rescheduleTimeSlots.map((slot) => (
                                <button
                                  key={slot.toISOString()}
                                  type="button"
                                  className={cn(
                                    'time-slot',
                                    rescheduleSlot &&
                                      rescheduleSlot.getTime() === slot.getTime() &&
                                      'time-slot--selected'
                                  )}
                                  onClick={() => setRescheduleSlot(slot)}
                                >
                                  {formatSlotTime(slot)}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        disabled={!rescheduleSlot || isConfirmingReschedule}
                        onClick={confirmReschedule}
                        style={{ marginTop: 'var(--space-md)' }}
                      >
                        {isConfirmingReschedule ? 'Saving…' : 'Confirm New Time'}
                      </Button>
                      <p className="empty-state" style={{ textAlign: 'left', padding: '0.5rem 0 0' }}>
                        Rescheduling will require the barber to confirm the new time again.
                      </p>
                    </>
                  )}
                </Card>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2 className="panel__title">Past Appointments</h2>
        {!isLoading && past.length === 0 && <p className="empty-state">No past appointments yet.</p>}
        <div className="appt-list">
          {past.map((appt) => (
            <AppointmentCard key={appt.id} appt={appt} showActions={false} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default ClientHomePage;
