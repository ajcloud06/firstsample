// Shared by the client booking flow's barber picker, calendar/slot grid, and
// "nearest available"/"any barber" logic. A "candidate" is either a specific
// staff member (a `barbers` row) or a synthetic stand-in for the shop itself
// (using barber_profiles.open_time/close_time) when the shop has no staff —
// callers don't need to special-case either shape past getCandidates().

import { supabase } from '@/services/supabase/client.js';
import { MIN_LEAD_TIME_MS, toMinutes, minutesOfDay } from './appointmentValidation.js';

export const SLOT_INCREMENT_MINUTES = 15;
export const NEAREST_AVAILABLE_MAX_DAYS = 14;

export async function getCandidates(barberProfileId) {
  const { data: staffRows } = await supabase
    .from('barbers')
    .select('*')
    .eq('barber_profile_id', barberProfileId)
    .eq('active', true)
    .order('name');

  if (staffRows && staffRows.length > 0) {
    return staffRows.map((s) => ({
      id: s.id,
      name: s.name,
      role: s.role,
      photoPath: s.photo_path,
      openTime: s.open_time,
      closeTime: s.close_time,
      isShop: false,
    }));
  }

  const { data: barberProfile } = await supabase
    .from('barber_profiles')
    .select('open_time, close_time')
    .eq('id', barberProfileId)
    .single();

  return [
    {
      id: null,
      name: null,
      role: null,
      photoPath: null,
      openTime: barberProfile.open_time,
      closeTime: barberProfile.close_time,
      isShop: true,
    },
  ];
}

export function candidateKey(candidate) {
  return candidate.id ?? 'shop';
}

// Same candidate shape as getCandidates(), scoped to one already-known
// staff member (or the shop itself, when barberId is null) — used by
// reschedule, which already knows exactly who an appointment is with and
// just needs that one candidate's hours, not the full picker list.
export async function getCandidateById(barberProfileId, barberId) {
  if (barberId) {
    const { data } = await supabase.from('barbers').select('*').eq('id', barberId).single();
    if (!data) return null;
    return {
      id: data.id,
      name: data.name,
      role: data.role,
      photoPath: data.photo_path,
      openTime: data.open_time,
      closeTime: data.close_time,
      isShop: false,
    };
  }

  const { data: barberProfile } = await supabase
    .from('barber_profiles')
    .select('open_time, close_time')
    .eq('id', barberProfileId)
    .single();

  return {
    id: null,
    name: null,
    role: null,
    photoPath: null,
    openTime: barberProfile.open_time,
    closeTime: barberProfile.close_time,
    isShop: true,
  };
}

// Upcoming appointments for one specific candidate, excluding a given
// appointment id — for reschedule, so the appointment being moved doesn't
// count as a conflict against its own current slot.
export async function loadCandidateAppointments(barberProfileId, candidate, excludeAppointmentId, days = NEAREST_AVAILABLE_MAX_DAYS) {
  const now = new Date();
  const rangeEnd = new Date(now.getTime());
  rangeEnd.setDate(rangeEnd.getDate() + days);

  let query = supabase
    .from('appointments')
    .select('id, start_time, end_time')
    .eq('barber_profile_id', barberProfileId)
    .in('status', ['PENDING', 'SCHEDULED'])
    .gte('start_time', now.toISOString())
    .lt('start_time', rangeEnd.toISOString());

  query = candidate.id ? query.eq('barber_id', candidate.id) : query.is('barber_id', null);
  if (excludeAppointmentId) query = query.neq('id', excludeAppointmentId);

  const { data } = await query;
  return data ?? [];
}

export function staffPhotoUrl(photoPath) {
  if (!photoPath) return null;
  return supabase.storage.from('barber-photos').getPublicUrl(photoPath).data.publicUrl;
}

export function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// One query covering every candidate for the next NEAREST_AVAILABLE_MAX_DAYS
// — cheaper than fetching per candidate/per day, and enough to drive the
// calendar, "nearest available", and the least-busy tiebreak below.
export async function loadUpcomingAppointments(barberProfileId, days = NEAREST_AVAILABLE_MAX_DAYS) {
  const now = new Date();
  const rangeEnd = new Date(now.getTime());
  rangeEnd.setDate(rangeEnd.getDate() + days);

  const { data } = await supabase
    .from('appointments')
    .select('barber_id, start_time, end_time')
    .eq('barber_profile_id', barberProfileId)
    .in('status', ['PENDING', 'SCHEDULED'])
    .gte('start_time', now.toISOString())
    .lt('start_time', rangeEnd.toISOString());

  return data ?? [];
}

// Closures (vacation/days off) overlapping the next `days` — same
// shape/window as loadUpcomingAppointments. barber_id null means the whole
// shop is closed that range; set means just that staff member.
export async function loadClosures(barberProfileId, days = NEAREST_AVAILABLE_MAX_DAYS) {
  const now = new Date();
  const rangeEnd = new Date(now.getTime());
  rangeEnd.setDate(rangeEnd.getDate() + days);

  const { data } = await supabase
    .from('closures')
    .select('barber_id, start_date, end_date')
    .eq('barber_profile_id', barberProfileId)
    .lte('start_date', rangeEnd.toISOString().slice(0, 10))
    .gte('end_date', now.toISOString().slice(0, 10));

  return data ?? [];
}

function isDateClosed(candidate, date, closures) {
  const dateStr = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  return closures.some(
    (c) => (c.barber_id === null || c.barber_id === candidate.id) && dateStr >= c.start_date && dateStr <= c.end_date
  );
}

// True only when every candidate in scope is closed that day (for "any
// barber," one staff member's day off shouldn't gray out a date other
// staff can still cover) — used to mark closed days directly on the
// calendar grid, before the client ever clicks in to see empty slots.
export function isDateClosedForCandidates(candidates, date, closures) {
  return candidates.length > 0 && candidates.every((c) => isDateClosed(c, date, closures));
}

export function groupAppointmentsByCandidate(appointments) {
  const map = new Map();
  for (const appt of appointments) {
    const key = appt.barber_id ?? 'shop';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(appt);
  }
  return map;
}

function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

// 15-minute-increment start times within `candidate`'s hours (minus the
// service duration, so it fits before closing) on `date`, excluding past
// times (today only), any day covered by `closures` (vacation/day off —
// whole-day, so no per-slot check needed), and anything overlapping
// `appointments` — the same overlap rule the DB's exclusion constraint
// enforces, computed here so the UI can show only real options instead of
// guess-and-fail.
export function getFreeSlotsForDay(candidate, date, durationMinutes, appointments, closures = []) {
  if (isDateClosed(candidate, date, closures)) return [];

  const openMin = toMinutes(candidate.openTime);
  const closeMin = toMinutes(candidate.closeTime);
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const now = new Date();
  const isToday = dayStart.toDateString() === now.toDateString();
  const earliestMinutesToday = isToday ? minutesOfDay(new Date(now.getTime() + MIN_LEAD_TIME_MS)) : -Infinity;

  const slots = [];
  for (let m = openMin; m + durationMinutes <= closeMin; m += SLOT_INCREMENT_MINUTES) {
    if (isToday && m < earliestMinutesToday) continue;

    const slotStart = new Date(dayStart.getTime() + m * 60_000);
    const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60_000);

    const overlaps = appointments.some((a) =>
      rangesOverlap(slotStart, slotEnd, new Date(a.start_time), new Date(a.end_time))
    );
    if (!overlaps) slots.push(slotStart);
  }
  return slots;
}

// Union of free slots across every candidate for a given day, deduped by
// time — used for the "any barber" day view. Which specific staff member
// actually gets assigned is resolved separately, only at booking time, by
// resolveBookingCandidate below.
export function getFreeSlotsForDayAnyCandidate(candidates, date, durationMinutes, appointmentsByCandidate, closures = []) {
  const byTime = new Map();
  for (const candidate of candidates) {
    const appts = appointmentsByCandidate.get(candidateKey(candidate)) ?? [];
    for (const slot of getFreeSlotsForDay(candidate, date, durationMinutes, appts, closures)) {
      byTime.set(slot.getTime(), slot);
    }
  }
  return [...byTime.values()].sort((a, b) => a - b);
}

// Scans forward day by day (capped) for the first day with any free slot,
// across whichever candidate(s) are in scope (all of them for "any barber",
// just the one for a specific staff pick).
export function findNearestAvailable(candidates, durationMinutes, appointmentsByCandidate, closures = [], maxDays = NEAREST_AVAILABLE_MAX_DAYS) {
  const today = new Date();
  for (let dayOffset = 0; dayOffset < maxDays; dayOffset++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + dayOffset);
    const slots = getFreeSlotsForDayAnyCandidate(candidates, date, durationMinutes, appointmentsByCandidate, closures);
    if (slots.length > 0) {
      return { date, slot: slots[0] };
    }
  }
  return null;
}

// Resolves "any barber" to one actual candidate at booking time: among
// candidates genuinely free at the clicked slot, picks whoever has the
// fewest PENDING/SCHEDULED appointments in the coming week (real
// availability first, least-busy tiebreak — not a full optimization
// engine). Returns null if, by the time of booking, nobody is actually free
// (e.g. a race with another booking).
export function resolveBookingCandidate(candidates, slotStart, durationMinutes, appointmentsByCandidate) {
  const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60_000);

  const eligible = candidates.filter((c) => {
    const appts = appointmentsByCandidate.get(candidateKey(c)) ?? [];
    return !appts.some((a) => rangesOverlap(slotStart, slotEnd, new Date(a.start_time), new Date(a.end_time)));
  });
  if (eligible.length === 0) return null;
  if (eligible.length === 1) return eligible[0];

  const weekEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const workloadThisWeek = (c) =>
    (appointmentsByCandidate.get(candidateKey(c)) ?? []).filter((a) => new Date(a.start_time) < weekEnd).length;

  return eligible.reduce((best, c) => (workloadThisWeek(c) < workloadThisWeek(best) ? c : best));
}
