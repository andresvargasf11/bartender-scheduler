'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

interface AvailRow { user_id: number; user_name: string; unavailable_dates: string; submitted_at: string; }

export default function AvailabilityManagerClient({ manager }: { manager: { name: string; role: 'manager' | 'bartender' } }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [rows, setRows] = useState<AvailRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/manager/availability?year=${year}&month=${month}`)
      .then(r => r.json())
      .then(d => { setRows(d); setLoading(false); });
  }, [year, month]);

  function changeMonth(delta: number) {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m); setYear(y);
  }

  function formatDates(datesJson: string) {
    const dates: string[] = JSON.parse(datesJson);
    if (dates.length === 0) return 'No days off submitted';
    return dates.sort().map(d => {
      const dt = new Date(d + 'T00:00:00');
      return `${dt.getMonth() + 1}/${dt.getDate()}`;
    }).join(', ');
  }

  return (
    <>
      <Nav role={manager.role} name={manager.name} />
      <main className="max-w-2xl mx-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => changeMonth(-1)} className="p-2 rounded-lg hover:bg-gray-100 text-xl">‹</button>
          <h2 className="text-lg font-semibold">{MONTHS[month - 1]} {year} — Availability</h2>
          <button onClick={() => changeMonth(1)} className="p-2 rounded-lg hover:bg-gray-100 text-xl">›</button>
        </div>

        {loading && <p className="text-center text-gray-400 py-8">Loading…</p>}

        {!loading && rows.length === 0 && (
          <p className="text-center text-gray-400 py-8">No staff have submitted availability for this month yet.</p>
        )}

        <div className="space-y-3">
          {rows.map(r => {
            const dates: string[] = JSON.parse(r.unavailable_dates);
            return (
              <div key={r.user_id} className="bg-white border border-gray-100 rounded-2xl p-4">
                <div className="flex items-start justify-between mb-2">
                  <p className="font-semibold">{r.user_name}</p>
                  <span className={`text-xs px-2 py-1 rounded-full ${dates.length === 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {dates.length === 0 ? 'All available' : `${dates.length} day${dates.length !== 1 ? 's' : ''} off`}
                  </span>
                </div>
                <p className="text-sm text-gray-500">{formatDates(r.unavailable_dates)}</p>
              </div>
            );
          })}
        </div>
      </main>
    </>
  );
}
