import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { todayISO } from '../utils/format';

interface AvailabilityCalendarProps {
  reservedRanges: { startDate: string; endDate: string }[];
  underMaintenance?: boolean;
}

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toISO(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function expandRanges(ranges: { startDate: string; endDate: string }[]): Set<string> {
  const dates = new Set<string>();
  ranges.forEach(({ startDate, endDate }) => {
    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      dates.add(toISO(d.getFullYear(), d.getMonth(), d.getDate()));
    }
  });
  return dates;
}

export default function AvailabilityCalendar({ reservedRanges, underMaintenance = false }: AvailabilityCalendarProps) {
  const today = todayISO();
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [month, setMonth] = useState(currentMonthStart);

  const booked = useMemo(() => expandRanges(reservedRanges), [reservedRanges]);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const canGoPrev = month.getTime() > currentMonthStart.getTime();

  return (
    <div className="avail-cal">
      <div className="avail-cal__head">
        <strong>
          Availability — {month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
        </strong>
        <div className="avail-cal__nav">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMonth(new Date(year, monthIndex - 1, 1))}
            disabled={!canGoPrev}
            aria-label="Previous month"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMonth(new Date(year, monthIndex + 1, 1))}
            aria-label="Next month"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="avail-cal__grid" role="grid" aria-label="Machine availability by day">
        {DOW.map((day) => (
          <span className="avail-cal__dow" key={day}>
            {day.slice(0, 1)}
          </span>
        ))}
        {cells.map((day, index) => {
          if (day === null) return <span className="avail-cal__day avail-cal__day--empty" key={`e-${index}`} />;
          const iso = toISO(year, monthIndex, day);
          const isPast = iso < today;
          const isBooked = booked.has(iso);
          const cls = [
            'avail-cal__day',
            isPast ? 'avail-cal__day--past' : '',
            !isPast && isBooked ? 'avail-cal__day--booked' : '',
            !isPast && !isBooked && underMaintenance ? 'avail-cal__day--maint' : '',
          ]
            .filter(Boolean)
            .join(' ');
          const label = isPast
            ? 'past'
            : isBooked
              ? 'already reserved'
              : underMaintenance
                ? 'under maintenance'
                : 'available';
          return (
            <span className={cls} key={iso} title={`${iso}: ${label}`} role="gridcell" aria-label={`${iso}: ${label}`}>
              {day}
            </span>
          );
        })}
      </div>
      <div className="avail-cal__legend">
        <span>
          <i className="avail-cal__dot avail-cal__dot--free" /> Free
        </span>
        <span>
          <i className="avail-cal__dot avail-cal__dot--booked" /> Reserved
        </span>
        <span>
          <i className="avail-cal__dot avail-cal__dot--maint" /> Maintenance
        </span>
      </div>
    </div>
  );
}
