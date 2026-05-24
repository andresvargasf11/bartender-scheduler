'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  return new Date(year, month - 1, 1).getDay();
}

function pad(n: number) { return String(n).padStart(2, '0'); }

export default function AvailabilityClient({ user }: { user: { id: number; name: string; role: 'manager' | 'bartender' } }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [unavailable, setUnavailable] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/staff/availability?year=${year}&month=${month}`)
      .then(r => r.json())
      .then(d => {
        setUnavailable(new Set(d.unavailable_dates));
        setLoading(false);
        setSaved(false);
      });
  }, [year, month]);

  function toggleDay(dateStr: string) {
    setUnavailable(prev => {
      const next = new Set(prev);
      if (next.has(dateStr)) next.delete(dateStr);
      else next.add(dateStr);
      return next;
    });
    setSaved(false);
  }

  async function save() {
    await fetch('/api/staff/availability', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year, month, unavailable_dates: Array.from(unavailable) }),
    });
    setSaved(true);
  }

  function changeMonth(delta: number) {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m); setYear(y);
  }

  const daysInMonth = getDaysInMonth(year, month);
  const firstDow = getFirstDayOfWeek(year, month);

  return (
    <>
      <Nav role={user.role} name={user.name} />
      <main className="max-w-2xl mx-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => changeMonth(-1)} className="p-2 rounded-lg hover:bg-gray-100 text-xl">‹</button>
          <h2 className="text-lg font-semibold">{MONTHS[month - 1]} {year}</h2>
          <button onClick={() => changeMonth(1)} className="p-2 rounded-lg hover:bg-gray-100 text-xl">›</button>
        </div>

        <p className="text-sm text-gray-500 mb-4 text-center">Tap days you are <strong>NOT available</strong> to work</p>

        {loading ? <p className="text-center text-gray-400 py-8">Loading…</p> : (
          <>
            <div className="grid grid-cols-7 gap-1 mb-4">
              {DAYS.map(d => (
                <div key={d} className="text-center text-xs font-medium text-gray-400 py-1">{d}</div>
              ))}
              {Array.from({ length: firstDow }).map((_, i) => <div key={`empty-${i}`} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const ds = `${year}-${pad(month)}-${pad(day)}`;
                const isUnavail = unavailable.has(ds);
                return (
                  <button
                    key={day}
                    onClick={() => toggleDay(ds)}
                    className={`aspect-square rounded-xl text-sm font-medium transition ${
                      isUnavail
                        ? 'bg-red-500 text-white'
                        : 'bg-white border border-gray-100 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 mb-6 text-sm text-gray-500">
              <span className="flex items-center gap-1"><span className="w-4 h-4 rounded bg-red-500 inline-block" /> Unavailable</span>
              <span className="flex items-center gap-1"><span className="w-4 h-4 rounded bg-white border border-gray-200 inline-block" /> Available</span>
            </div>

            {unavailable.size > 0 && (
              <p className="text-sm text-gray-500 mb-3">{unavailable.size} day{unavailable.size !== 1 ? 's' : ''} marked unavailable</p>
            )}

            <button
              onClick={save}
              className={`w-full py-3 rounded-xl font-semibold text-base transition ${
                saved ? 'bg-green-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {saved ? '✓ Saved!' : 'Save availability'}
            </button>
          </>
        )}
      </main>
    </>
  );
}
