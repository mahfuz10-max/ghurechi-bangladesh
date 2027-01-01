import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { bn, digits, currentYear, validYear } from './year'

export default function YearPicker({ year, onChange }) {
  const adjust = (delta) =>
    onChange(
      String(
        Math.min(
          9999,
          Math.max(1000, Number(validYear(year) ? year : currentYear) + delta),
        ),
      ),
    )
  return (
    <div className="year-row">
      <label htmlFor="year">
        <CalendarDays size={18} />
        ভ্রমণের বছর
      </label>
      <div>
        <button aria-label="আগের বছর" onClick={() => adjust(-1)}>
          <ChevronLeft />
        </button>
        <input
          id="year"
          autoComplete="off"
          inputMode="numeric"
          maxLength={4}
          value={bn(year)}
          placeholder={bn(currentYear)}
          aria-invalid={!validYear(year)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(digits(e.target.value))}
        />
        <button aria-label="পরের বছর" onClick={() => adjust(1)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
