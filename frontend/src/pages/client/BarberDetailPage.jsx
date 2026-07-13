import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/services/supabase/client.js';
import { useClientAuth } from '@/contexts/ClientAuthContext.jsx';
import { cn } from '@/utils/cn.js';
import Card from '@/components/ui/Card.jsx';
import Button from '@/components/ui/Button.jsx';
import Calendar from '@/components/ui/Calendar.jsx';
import ClientAuthPanel from '@/components/client-auth/ClientAuthPanel.jsx';
import { formatHours, describeAppointmentError } from '@/utils/appointmentValidation.js';
import {
  getCandidates,
  loadUpcomingAppointments,
  loadClosures,
  groupAppointmentsByCandidate,
  getFreeSlotsForDayAnyCandidate,
  findNearestAvailable,
  resolveBookingCandidate,
  isDateClosedForCandidates,
  candidateKey,
  staffPhotoUrl,
  initials,
} from '@/utils/availability.js';
import '@/styles/client/barber-directory.css';
import '@/styles/dashboard/dashboard-shared.css';
import '@/styles/auth/auth.css';

function formatSlotTime(date) {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatSlotDate(date) {
  return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

// Survives a real page reload (Google's OAuth redirect fully leaves the
// SPA) so the booking selection can be restored and auto-resumed once auth
// completes, instead of forcing the user to re-pick everything.
const PENDING_BOOKING_PREFIX = 'pendingBooking:';

function readPendingBooking(barberId) {
  try {
    const raw = sessionStorage.getItem(PENDING_BOOKING_PREFIX + barberId);
    sessionStorage.removeItem(PENDING_BOOKING_PREFIX + barberId);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writePendingBooking(barberId, data) {
  try {
    sessionStorage.setItem(PENDING_BOOKING_PREFIX + barberId, JSON.stringify(data));
  } catch {
    // sessionStorage unavailable (e.g. private browsing) — booking still
    // works, it just won't survive a real page reload.
  }
}

function clearPendingBooking(barberId) {
  try {
    sessionStorage.removeItem(PENDING_BOOKING_PREFIX + barberId);
  } catch {
    // ignore
  }
}

function PickerCard({ selected, onClick, className, children }) {
  return (
    <Card
      interactive
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={cn('card-selectable', selected && 'card--selected', className)}
    >
      {children}
    </Card>
  );
}

function BarberDetailPage() {
  const { id: barberId } = useParams();
  const { session, clientProfile, completeProfile } = useClientAuth();
  const navigate = useNavigate();

  const [barber, setBarber] = useState(null);
  const [services, setServices] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [closures, setClosures] = useState([]);
  const [rating, setRating] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showBooking, setShowBooking] = useState(false);

  const [selectedCandidateKey, setSelectedCandidateKey] = useState(null);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [nearestAvailableError, setNearestAvailableError] = useState('');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [needsPhone, setNeedsPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);

  useEffect(() => {
    Promise.all([
      supabase.from('barber_profiles').select('*').eq('id', barberId).single(),
      supabase
        .from('services')
        .select('*')
        .eq('barber_profile_id', barberId)
        .eq('active', true)
        .order('name'),
      getCandidates(barberId),
      loadUpcomingAppointments(barberId),
      loadClosures(barberId),
      supabase.from('barber_public_ratings').select('*').eq('barber_profile_id', barberId).maybeSingle(),
    ])
      .then(([barberRes, servicesRes, candidateList, upcomingAppointments, closureList, ratingRes]) => {
        setBarber(barberRes.data);
        setServices(servicesRes.data ?? []);
        setCandidates(candidateList);
        setAppointments(upcomingAppointments);
        setClosures(closureList);
        setRating(ratingRes.data ?? null);
        // A shop with no staff has exactly one synthetic "shop" candidate —
        // auto-select it so the barber-picker section never renders for
        // today's single-barber shops.
        if (candidateList.length === 1 && candidateList[0].isShop) {
          setSelectedCandidateKey('shop');
        }

        // Restore a selection saved right before a Google redirect (see
        // handleBook) if it's still valid, and re-arm the auth flow so
        // submitBooking() picks up automatically once session/phone exist.
        const pending = readPendingBooking(barberId);
        if (pending) {
          const serviceStillExists = (servicesRes.data ?? []).some((s) => s.id === pending.serviceId);
          const candidateStillValid =
            pending.candidateKey === 'any' || candidateList.some((c) => candidateKey(c) === pending.candidateKey);
          const slot = new Date(pending.slotISO);
          if (serviceStillExists && candidateStillValid && slot.getTime() > Date.now()) {
            setSelectedCandidateKey(pending.candidateKey);
            setSelectedServiceId(pending.serviceId);
            setSelectedDate(new Date(pending.dateISO));
            setSelectedSlot(slot);
            setNeedsAuth(true);
            setShowBooking(true);
          }
        }
      })
      .finally(() => setIsLoading(false));
  }, [barberId]);

  const hasStaff = candidates.length > 0 && !candidates[0].isShop;
  const appointmentsByCandidate = useMemo(
    () => groupAppointmentsByCandidate(appointments),
    [appointments]
  );

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId),
    [services, selectedServiceId]
  );

  const effectiveCandidates = useMemo(() => {
    if (!selectedCandidateKey) return [];
    if (selectedCandidateKey === 'any') return candidates;
    return candidates.filter((c) => candidateKey(c) === selectedCandidateKey);
  }, [candidates, selectedCandidateKey]);

  const timeSlots = useMemo(() => {
    if (!selectedDate || !selectedService || effectiveCandidates.length === 0) return [];
    return getFreeSlotsForDayAnyCandidate(
      effectiveCandidates,
      selectedDate,
      selectedService.duration_minutes,
      appointmentsByCandidate,
      closures
    );
  }, [selectedDate, selectedService, effectiveCandidates, appointmentsByCandidate, closures]);

  function selectCandidate(key) {
    setSelectedCandidateKey(key);
    setSelectedServiceId('');
    setSelectedDate(null);
    setSelectedSlot(null);
    setShowCalendar(false);
    setNearestAvailableError('');
    setError('');
  }

  function selectService(id) {
    setSelectedServiceId(id);
    setSelectedDate(null);
    setSelectedSlot(null);
    setShowCalendar(false);
    setNearestAvailableError('');
    setError('');
  }

  function handleNearestAvailable() {
    setNearestAvailableError('');
    const result = findNearestAvailable(
      effectiveCandidates,
      selectedService.duration_minutes,
      appointmentsByCandidate,
      closures
    );
    if (!result) {
      setNearestAvailableError('No availability in the next two weeks — try picking a specific date.');
      return;
    }
    setShowCalendar(false);
    setSelectedDate(result.date);
    setSelectedSlot(result.slot);
  }

  function handlePickDate(date) {
    setSelectedDate(date);
    setSelectedSlot(null);
  }

  // Runs the actual booking once we know a session (and a phone number)
  // exist — called directly for an already-authenticated click, and again
  // by the effect below once an inline sign-in completes, so both paths
  // share one implementation.
  async function submitBooking() {
    setError('');

    let barberIdToBook = null;
    if (selectedCandidateKey === 'any') {
      const resolved = resolveBookingCandidate(
        candidates,
        selectedSlot,
        selectedService.duration_minutes,
        appointmentsByCandidate
      );
      if (!resolved) {
        setError('That time is no longer available — pick another.');
        return;
      }
      barberIdToBook = resolved.id;
    } else {
      const candidate = candidates.find((c) => candidateKey(c) === selectedCandidateKey);
      barberIdToBook = candidate?.id ?? null;
    }

    const start = selectedSlot;
    const end = new Date(start.getTime() + selectedService.duration_minutes * 60_000);

    setIsSubmitting(true);
    try {
      // Find-or-create this client's own roster row with this barber — the
      // appointments insert below depends on it existing (see clients_self_*
      // RLS policies).
      let clientRowId;
      const { data: existingClient } = await supabase
        .from('clients')
        .select('id')
        .eq('barber_profile_id', barberId)
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (existingClient) {
        clientRowId = existingClient.id;
      } else {
        const { data: createdClient, error: clientError } = await supabase
          .from('clients')
          .insert({
            barber_profile_id: barberId,
            user_id: session.user.id,
            name: clientProfile.name,
            email: session.user.email,
            phone: clientProfile.phone,
          })
          .select('id')
          .single();

        if (clientError && clientError.code === '23505') {
          const { data: retried } = await supabase
            .from('clients')
            .select('id')
            .eq('barber_profile_id', barberId)
            .eq('user_id', session.user.id)
            .single();
          clientRowId = retried.id;
        } else if (clientError) {
          throw clientError;
        } else {
          clientRowId = createdClient.id;
        }
      }

      const { data: created, error: appointmentError } = await supabase
        .from('appointments')
        .insert({
          barber_profile_id: barberId,
          barber_id: barberIdToBook,
          client_id: clientRowId,
          service_id: selectedService.id,
          start_time: start.toISOString(),
          end_time: end.toISOString(),
        })
        .select('status')
        .single();

      if (appointmentError) {
        setError(describeAppointmentError(appointmentError));
        return;
      }

      clearPendingBooking(barberId);
      navigate('/client/home', { state: { justBooked: true, status: created.status } });
    } catch {
      setError('Could not book the appointment. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleBook() {
    if (!session) {
      // Persisted in case sign-in ends up being Google — a real OAuth
      // redirect leaves this page entirely, so in-memory state alone
      // wouldn't survive it. Harmless no-op for the email/phone paths,
      // which never actually reload.
      writePendingBooking(barberId, {
        candidateKey: selectedCandidateKey,
        serviceId: selectedServiceId,
        dateISO: selectedDate.toISOString(),
        slotISO: selectedSlot.toISOString(),
      });
      setNeedsAuth(true);
      return;
    }
    submitBooking();
  }

  // Fires once an inline sign-in (triggered by handleBook above) completes.
  // Waits for clientProfile itself (not just session) before deciding
  // whether a phone is missing — Google's sign-in sets session and
  // clientProfile in two separate steps, so checking phone too early would
  // show the "add phone" step even for accounts that already have one.
  useEffect(() => {
    if (!needsAuth || !session || !clientProfile) return;
    if (!clientProfile.phone) {
      setNeedsPhone(true);
      return;
    }
    setNeedsAuth(false);
    setNeedsPhone(false);
    submitBooking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsAuth, session, clientProfile]);

  async function handleAddPhone(event) {
    event.preventDefault();
    setError('');
    setIsSavingPhone(true);
    try {
      // Updates clientProfile in context; the effect above re-fires once it
      // does and continues the booking automatically — no extra step here.
      await completeProfile(phoneInput.trim());
    } catch {
      setError('Could not save your phone number. Try again.');
    } finally {
      setIsSavingPhone(false);
    }
  }

  if (isLoading) return null;

  if (!barber) {
    return (
      <div className="barber-directory">
        <p className="empty-state">Barber not found. <Link to="/client/barbers">Back to directory</Link></p>
      </div>
    );
  }

  const canBook = Boolean(selectedCandidateKey && selectedServiceId && selectedDate && selectedSlot);

  function handleBack() {
    if (showBooking) {
      setShowBooking(false);
    } else {
      navigate('/client/barbers');
    }
  }

  return (
    <div className="barber-directory">
      <title>{barber.business_name} — BookSlot</title>

      <button type="button" className="back-arrow" onClick={handleBack}>
        <ArrowLeft size={18} aria-hidden="true" />
        {showBooking ? 'Back to shop details' : 'Back to all shops'}
      </button>

      <div className="shop-header">
        {barber.avatar_url ? (
          <img className="shop-header__avatar" src={barber.avatar_url} alt={barber.business_name} />
        ) : (
          <span className="shop-header__avatar shop-header__avatar--fallback" aria-hidden="true">
            {initials(barber.business_name)}
          </span>
        )}
        <div>
          <h1 className="barber-directory__title">{barber.business_name}</h1>
          <div className="shop-header__meta">
            {barber.category && <span className="barber-card__category">{barber.category}</span>}
            {rating && <span className="barber-card__rating">★ {rating.avg_rating} ({rating.review_count})</span>}
          </div>
        </div>
      </div>

      {!showBooking && (
        <>
          {barber.bio && (
            <div className="panel">
              <h2 className="panel__title">About</h2>
              <p>{barber.bio}</p>
            </div>
          )}

          <div className="panel">
            <h2 className="panel__title">Location &amp; Contact</h2>
            <div className="shop-info-grid">
              {barber.address && (
                <div>
                  <div className="shop-info-grid__label">Address</div>
                  <p>{barber.address}</p>
                  <a
                    className="auth-link"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(barber.address)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Get directions
                  </a>
                </div>
              )}
              {barber.phone && (
                <div>
                  <div className="shop-info-grid__label">Phone</div>
                  <p><a className="auth-link" href={`tel:${barber.phone}`}>{barber.phone}</a></p>
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <h2 className="panel__title">Opening Hours</h2>
            <p>{formatHours(barber.open_time, barber.close_time)}</p>
          </div>

          {hasStaff && (
            <div className="panel">
              <h2 className="panel__title">Our Team</h2>
              <div className="barber-picker">
                {candidates.map((candidate) => {
                  const url = staffPhotoUrl(candidate.photoPath);
                  return (
                    <Card key={candidate.id}>
                      <div className="barber-picker__card">
                        {url ? (
                          <img className="barber-picker__avatar" src={url} alt={candidate.name} />
                        ) : (
                          <span className="barber-picker__avatar barber-picker__avatar--fallback" aria-hidden="true">
                            {initials(candidate.name)}
                          </span>
                        )}
                        <span className="barber-picker__name">{candidate.name}</span>
                        {candidate.role && <span className="barber-picker__role">{candidate.role}</span>}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          <div className="panel">
            <h2 className="panel__title">Services</h2>
            {services.length === 0 ? (
              <p className="empty-state">This barber hasn&apos;t added any services yet.</p>
            ) : (
              <div className="service-grid">
                {services.map((service) => (
                  <Card key={service.id}>
                    <div className="service-card__header">
                      <span className="service-card__name">{service.name}</span>
                      <span className="service-card__price">${Number(service.price).toFixed(2)}</span>
                    </div>
                    {service.description && (
                      <p className="service-card__description">{service.description}</p>
                    )}
                    <p className="service-card__duration">{service.duration_minutes} min</p>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={services.length === 0}
              onClick={() => setShowBooking(true)}
            >
              Book an Appointment
            </Button>
          </div>
        </>
      )}

      {showBooking && (
        <>
          {hasStaff && (
            <div className="booking-section">
              <h2 className="booking-section__title">Choose your barber</h2>
              <div className="barber-picker">
                <PickerCard selected={selectedCandidateKey === 'any'} onClick={() => selectCandidate('any')}>
                  <div className="barber-picker__card">
                    <span className="barber-picker__avatar barber-picker__avatar--fallback" aria-hidden="true">
                      ★
                    </span>
                    <span className="barber-picker__name">Any barber</span>
                    <span className="barber-picker__subtitle">We&apos;ll find the best match</span>
                  </div>
                </PickerCard>
                {candidates.map((candidate) => {
                  const url = staffPhotoUrl(candidate.photoPath);
                  return (
                    <PickerCard
                      key={candidate.id}
                      selected={selectedCandidateKey === candidateKey(candidate)}
                      onClick={() => selectCandidate(candidateKey(candidate))}
                    >
                      <div className="barber-picker__card">
                        {url ? (
                          <img className="barber-picker__avatar" src={url} alt={candidate.name} />
                        ) : (
                          <span className="barber-picker__avatar barber-picker__avatar--fallback" aria-hidden="true">
                            {initials(candidate.name)}
                          </span>
                        )}
                        <span className="barber-picker__name">{candidate.name}</span>
                        {candidate.role && <span className="barber-picker__role">{candidate.role}</span>}
                      </div>
                    </PickerCard>
                  );
                })}
              </div>
            </div>
          )}

          {selectedCandidateKey && (
            <div className="booking-section">
              <h2 className="booking-section__title">Choose a service</h2>
              <div className="service-grid">
                {services.map((service) => (
                  <PickerCard
                    key={service.id}
                    selected={selectedServiceId === service.id}
                    onClick={() => selectService(service.id)}
                  >
                    <div className="service-card__header">
                      <span className="service-card__name">{service.name}</span>
                      <span className="service-card__price">${Number(service.price).toFixed(2)}</span>
                    </div>
                    {service.description && (
                      <p className="service-card__description">{service.description}</p>
                    )}
                    <p className="service-card__duration">{service.duration_minutes} min</p>
                  </PickerCard>
                ))}
              </div>
            </div>
          )}

          {selectedService && (
            <div className="booking-section">
              <h2 className="booking-section__title">Choose a date</h2>
              <div className="date-options">
                <PickerCard selected={false} onClick={handleNearestAvailable}>
                  <div className="date-option__title">Nearest available</div>
                  <p className="date-option__subtitle">Jump to the soonest open time slot.</p>
                </PickerCard>
                <PickerCard selected={showCalendar} onClick={() => setShowCalendar((v) => !v)}>
                  <div className="date-option__title">Choose your date</div>
                  <p className="date-option__subtitle">Browse a full calendar.</p>
                </PickerCard>
              </div>
              {nearestAvailableError && (
                <div className="auth-form__error" style={{ marginBottom: 'var(--space-sm)' }}>
                  {nearestAvailableError}
                </div>
              )}

              {showCalendar && (
                <div style={{ marginBottom: 'var(--space-md)' }}>
                  <Calendar
                    value={selectedDate}
                    onChange={handlePickDate}
                    isDateUnavailable={(date) => isDateClosedForCandidates(effectiveCandidates, date, closures)}
                  />
                </div>
              )}

              {selectedDate && (
                <div>
                  <p className="date-option__subtitle" style={{ marginBottom: '0.75rem' }}>
                    {formatSlotDate(selectedDate)}
                  </p>
                  {timeSlots.length === 0 ? (
                    <p className="empty-state">No times available this day.</p>
                  ) : (
                    <div className="time-slot-grid">
                      {timeSlots.map((slot) => (
                        <button
                          key={slot.toISOString()}
                          type="button"
                          className={cn(
                            'time-slot',
                            selectedSlot && selectedSlot.getTime() === slot.getTime() && 'time-slot--selected'
                          )}
                          onClick={() => setSelectedSlot(slot)}
                        >
                          {formatSlotTime(slot)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="panel">
            <Button type="button" variant="primary" size="lg" disabled={!canBook || isSubmitting} onClick={handleBook}>
              {isSubmitting ? 'Booking…' : 'Book Appointment'}
            </Button>
            {error && <div className="auth-form__error" style={{ marginTop: '1rem' }}>{error}</div>}

            {needsAuth && !session && (
              <div style={{ marginTop: 'var(--space-lg)' }}>
                <h2 className="booking-section__title">Sign in to confirm your booking</h2>
                <p className="date-option__subtitle" style={{ marginBottom: 'var(--space-sm)' }}>
                  Your selections are saved — sign in or create an account to finish booking.
                </p>
                <ClientAuthPanel onAuthenticated={() => {}} googleRedirectPath={`/client/barbers/${barberId}`} />
              </div>
            )}

            {needsAuth && session && needsPhone && (
              <div style={{ marginTop: 'var(--space-lg)' }}>
                <h2 className="booking-section__title">Add your phone number</h2>
                <p className="date-option__subtitle" style={{ marginBottom: 'var(--space-sm)' }}>
                  Barbers use this to reach you about your booking.
                </p>
                <form className="auth-form" onSubmit={handleAddPhone}>
                  <div className="form-field">
                    <label className="form-label" htmlFor="detail-phone">Phone number</label>
                    <input
                      id="detail-phone"
                      type="tel"
                      className="form-input"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      autoComplete="tel"
                      required
                    />
                  </div>
                  <Button type="submit" variant="primary" size="lg" disabled={isSavingPhone}>
                    {isSavingPhone ? 'Saving…' : 'Continue'}
                  </Button>
                </form>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default BarberDetailPage;
