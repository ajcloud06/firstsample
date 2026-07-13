import { useEffect, useState } from 'react';
import { supabase } from '@/services/supabase/client.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import Button from '@/components/ui/Button.jsx';
import Calendar from '@/components/ui/Calendar.jsx';
import '@/styles/dashboard/dashboard-shared.css';
import '@/styles/auth/auth.css';

function formatClosureDate(dateStr) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function toDateOnlyString(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function SettingsPage() {
  const { profile } = useAuth();
  const [openTime, setOpenTime] = useState(profile?.open_time?.slice(0, 5) ?? '09:00');
  const [closeTime, setCloseTime] = useState(profile?.close_time?.slice(0, 5) ?? '18:00');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const [staff, setStaff] = useState([]);
  const [closures, setClosures] = useState([]);
  const [isLoadingClosures, setIsLoadingClosures] = useState(true);
  const [closureStaffId, setClosureStaffId] = useState('');
  const [closureReason, setClosureReason] = useState('');
  const [closureRangeStart, setClosureRangeStart] = useState(null);
  const [closureRangeEnd, setClosureRangeEnd] = useState(null);
  const [isAddingClosure, setIsAddingClosure] = useState(false);
  const [closureError, setClosureError] = useState('');

  async function loadClosuresData() {
    const [staffRes, closuresRes] = await Promise.all([
      supabase.from('barbers').select('id, name').eq('active', true).order('name'),
      supabase.from('closures').select('*, staff:barbers(name)').order('start_date'),
    ]);
    setStaff(staffRes.data ?? []);
    setClosures(closuresRes.data ?? []);
  }

  useEffect(() => {
    loadClosuresData().finally(() => setIsLoadingClosures(false));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaved(false);
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('barber_profiles')
        .update({ open_time: openTime, close_time: closeTime })
        .eq('id', profile.id);
      if (error) throw error;
      setSaved(true);
    } catch {
      setError('Could not save your hours. Make sure closing time is after opening time.');
    } finally {
      setIsSubmitting(false);
    }
  }

  // Click-to-build-range, same interaction as a typical date-range picker:
  // first click sets the start; a later click extends the end; an earlier
  // click restarts the range from there. A single click alone (no second
  // click) is submittable as-is — a one-day closure.
  function handleCalendarPick(date) {
    if (!closureRangeStart || closureRangeEnd) {
      setClosureRangeStart(date);
      setClosureRangeEnd(null);
    } else if (date < closureRangeStart) {
      setClosureRangeStart(date);
      setClosureRangeEnd(null);
    } else {
      setClosureRangeEnd(date);
    }
  }

  function clearClosureRange() {
    setClosureRangeStart(null);
    setClosureRangeEnd(null);
  }

  async function handleAddClosure(event) {
    event.preventDefault();
    setClosureError('');
    if (!closureRangeStart) {
      setClosureError('Pick a date on the calendar first.');
      return;
    }
    setIsAddingClosure(true);
    try {
      const { error } = await supabase.from('closures').insert({
        barber_profile_id: profile.id,
        barber_id: closureStaffId || null,
        start_date: toDateOnlyString(closureRangeStart),
        end_date: toDateOnlyString(closureRangeEnd ?? closureRangeStart),
        reason: closureReason.trim() || null,
      });
      if (error) throw error;
      setClosureStaffId('');
      setClosureReason('');
      clearClosureRange();
      await loadClosuresData();
    } catch {
      setClosureError('Could not add the closure.');
    } finally {
      setIsAddingClosure(false);
    }
  }

  async function handleDeleteClosure(id) {
    await supabase.from('closures').delete().eq('id', id);
    setClosures((current) => current.filter((c) => c.id !== id));
  }

  return (
    <div>
      <title>Settings — Dashboard</title>

      <div className="page-header">
        <h1 className="page-header__title">Settings</h1>
        <p className="page-header__subtitle">Profile and business settings.</p>
      </div>

      <div className="panel">
        <h2 className="panel__title">Working Hours</h2>
        <p className="empty-state" style={{ padding: '0 0 1rem', textAlign: 'left' }}>
          Clients can only book appointments within this daily window.
        </p>
        <form className="inline-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label" htmlFor="open-time">Opens at</label>
            <input
              id="open-time"
              type="time"
              className="form-input"
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label" htmlFor="close-time">Closes at</label>
            <input
              id="close-time"
              type="time"
              className="form-input"
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              required
            />
          </div>
          <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save Hours'}
          </Button>
        </form>
        {saved && <p style={{ color: 'var(--color-primary)', marginTop: '1rem' }}>Saved.</p>}
        {error && <div className="auth-form__error" style={{ marginTop: '1rem' }}>{error}</div>}
      </div>

      <div className="panel">
        <h2 className="panel__title">Closures &amp; Time Off</h2>
        <p className="empty-state" style={{ padding: '0 0 1rem', textAlign: 'left' }}>
          Block off a vacation, a day off, or a holiday — clients won&apos;t see any open times
          during this range. Leave "Applies to" as "Whole shop" to close everyone, or pick one
          staff member to close just their schedule.
        </p>
        <form onSubmit={handleAddClosure}>
          <div className="form-field" style={{ maxWidth: '320px', marginBottom: 'var(--space-md)' }}>
            <label className="form-label" htmlFor="closure-staff">Applies to</label>
            <select
              id="closure-staff"
              className="form-input"
              value={closureStaffId}
              onChange={(e) => setClosureStaffId(e.target.value)}
            >
              <option value="">Whole shop</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <Calendar value={null} rangeStart={closureRangeStart} rangeEnd={closureRangeEnd} onChange={handleCalendarPick} />

          <p className="empty-state" style={{ textAlign: 'left', padding: '0.5rem 0 0' }}>
            {!closureRangeStart && 'Click a date to start, then another to block a range.'}
            {closureRangeStart && !closureRangeEnd &&
              `Selected: ${closureRangeStart.toLocaleDateString([], { month: 'short', day: 'numeric' })} — click another date to extend, or add now to block just this day.`}
            {closureRangeStart && closureRangeEnd &&
              `Selected: ${closureRangeStart.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${closureRangeEnd.toLocaleDateString([], { month: 'short', day: 'numeric' })}`}
            {closureRangeStart && (
              <button type="button" className="auth-link" style={{ marginLeft: '0.5rem' }} onClick={clearClosureRange}>
                Clear
              </button>
            )}
          </p>

          <div className="inline-form" style={{ marginTop: 'var(--space-md)' }}>
            <div className="form-field">
              <label className="form-label" htmlFor="closure-reason">Reason (optional)</label>
              <input
                id="closure-reason"
                className="form-input"
                placeholder="e.g. Vacation"
                value={closureReason}
                onChange={(e) => setClosureReason(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" size="md" disabled={isAddingClosure || !closureRangeStart}>
              {isAddingClosure ? 'Adding…' : 'Add Closure'}
            </Button>
          </div>
        </form>
        {closureError && <div className="auth-form__error" style={{ marginTop: '1rem' }}>{closureError}</div>}

        {!isLoadingClosures && closures.length === 0 && (
          <div className="empty-state">No closures scheduled.</div>
        )}
        {closures.length > 0 && (
          <table className="dash-table" style={{ marginTop: 'var(--space-md)' }}>
            <thead>
              <tr>
                <th>Applies to</th>
                <th>Dates</th>
                <th>Reason</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {closures.map((closure) => (
                <tr key={closure.id}>
                  <td>{closure.staff?.name ?? 'Whole shop'}</td>
                  <td>{formatClosureDate(closure.start_date)} – {formatClosureDate(closure.end_date)}</td>
                  <td>{closure.reason || '—'}</td>
                  <td className="dash-table__actions">
                    <button className="icon-btn" type="button" onClick={() => handleDeleteClosure(closure.id)}>
                      Delete
                    </button>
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

export default SettingsPage;
