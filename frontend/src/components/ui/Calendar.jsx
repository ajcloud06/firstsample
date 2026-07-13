import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn.js';
import '@/styles/ui/calendar.css';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSameDay(a, b) {
  return (
    a instanceof Date &&
    b instanceof Date &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Calendar — Sunday–Saturday month grid with Prev/Next navigation. Only past
 * dates are disabled; selecting a day calls onChange with a local Date at
 * midnight for that day.
 *
 * @param {Date|null} value - the currently-selected day, if any (single-select use)
 * @param {(date: Date) => void} onChange
 * @param {Date|null} [rangeStart] - optional range highlight, for range-picking use
 *   (e.g. blocking off a span of days) — inert/ignored for single-select callers
 * @param {Date|null} [rangeEnd]
 * @param {(date: Date) => boolean} [isDateUnavailable] - marks a day closed
 *   (e.g. the barber's day off) — disabled and visually distinct from a
 *   plain past date, shown up front instead of only after clicking in
 */
function Calendar({ value, onChange, rangeStart, rangeEnd, isDateUnavailable }) {
  const today = startOfDay(new Date());
  const initial = value instanceof Date ? value : today;
  const [viewMonth, setViewMonth] = useState(initial.getMonth());
  const [viewYear, setViewYear] = useState(initial.getFullYear());

  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const leadingBlanks = firstOfMonth.getDay();

  const cells = [];
  for (let i = 0; i < leadingBlanks; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(viewYear, viewMonth, day));

  function goToPrevMonth() {
    const prev = new Date(viewYear, viewMonth - 1, 1);
    setViewMonth(prev.getMonth());
    setViewYear(prev.getFullYear());
  }

  function goToNextMonth() {
    const next = new Date(viewYear, viewMonth + 1, 1);
    setViewMonth(next.getMonth());
    setViewYear(next.getFullYear());
  }

  return (
    <div className="calendar">
      <div className="calendar__header">
        <button type="button" className="calendar__nav" onClick={goToPrevMonth} aria-label="Previous month">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <span className="calendar__title">
          {firstOfMonth.toLocaleDateString([], { month: 'long', year: 'numeric' })}
        </span>
        <button type="button" className="calendar__nav" onClick={goToNextMonth} aria-label="Next month">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="calendar__weekdays">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label} className="calendar__weekday">{label}</span>
        ))}
      </div>

      <div className="calendar__grid">
        {cells.map((date, i) => {
          if (!date) {
            return <span key={`blank-${i}`} className="calendar__day calendar__day--blank" aria-hidden="true" />;
          }
          const closed = Boolean(isDateUnavailable?.(date));
          return (
            <button
              key={date.toISOString()}
              type="button"
              className={cn(
                'calendar__day',
                isSameDay(date, value) && 'calendar__day--selected',
                (isSameDay(date, rangeStart) || isSameDay(date, rangeEnd)) && 'calendar__day--selected',
                rangeStart && rangeEnd && date > rangeStart && date < rangeEnd && 'calendar__day--in-range',
                isSameDay(date, today) && 'calendar__day--today',
                closed && 'calendar__day--closed'
              )}
              disabled={date < today || closed}
              title={closed ? 'Closed' : undefined}
              onClick={() => onChange(date)}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default Calendar;
