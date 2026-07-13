// Shared between the initial booking form (BarberDetailPage) and rescheduling
// an existing appointment (ClientHomePage) — both need the same "at least an
// hour out, and within the barber's hours" guardrails.

export const MIN_LEAD_TIME_MS = 60 * 60 * 1000;

export function toMinutes(timeString) {
  const [h, m] = timeString.split(':').map(Number);
  return h * 60 + m;
}

export function minutesOfDay(date) {
  return date.getHours() * 60 + date.getMinutes();
}

export function formatHours(open, close) {
  const fmt = (t) => {
    const [h, m] = t.split(':').map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };
  return `${fmt(open)} – ${fmt(close)}`;
}

// Local YYYY-MM-DDTHH:mm for a datetime-local "min" attribute — using ISO
// directly would shift by the timezone offset.
export function toLocalDateTimeInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function minBookableDateTimeValue() {
  return toLocalDateTimeInputValue(new Date(Date.now() + MIN_LEAD_TIME_MS));
}

export function validateBookingTime(barber, startDate, endDate) {
  if (startDate.getTime() < Date.now() + MIN_LEAD_TIME_MS) {
    return 'Bookings need to be made at least an hour in advance.';
  }
  if (!barber) return 'Barber not loaded yet.';
  const openMin = toMinutes(barber.open_time);
  const closeMin = toMinutes(barber.close_time);
  if (minutesOfDay(startDate) < openMin || minutesOfDay(endDate) > closeMin) {
    return `This barber is open ${formatHours(barber.open_time, barber.close_time)}.`;
  }
  return '';
}

export function describeAppointmentError(error) {
  if (error?.code === '23P01') return 'That time is no longer available — pick another.';
  if (error?.message?.includes('start_time must be in the future')) {
    return 'That time has already passed — pick another.';
  }
  return 'Could not save the appointment. Try again.';
}
