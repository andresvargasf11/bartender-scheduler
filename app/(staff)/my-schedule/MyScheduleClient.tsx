'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

interface Shift {
  id: number;
  date: string;
  template_name: string;
  start_time: string;
  end_time: string;
  assignments: Array<{ user_id: number; user_name: string; conflict: number }>;
}

interface Schedule {
  published: boolean;
  shifts: Shift[];
}

export default function MyScheduleClient({ user }: { user: { id: number; name: string; role: 'manager' | 'bartender' } }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/schedule?year=${year}&month=${month}`)
      .then(r => r.json())
      .then(d => { setSchedule(d); setLoading(false); });
  }, [year, month]);

  const myShifts = schedule?.shifts.filter(s => s.assignments.some(a => a.user_id === user.id)) ?? [];

  function changeMonth(delta: number) {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m); setYear(y);
  }

  return (
    <>
      <Nav role={user.role} name={user.name} />
      <main className="max-w-2xl mx-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => changeMonth(-1)} className="p-2 rounded-lg hover:bg-gray-100 text-xl">‹</button>
          <h2 className="text-lg font-semibold">{MONTHS[month - 1]} {year}</h2>
          <button onClick={() => changeMonth(1)} className="p-2 rounded-lg hover:bg-gray-100 text-xl">›</button>
        </div>

        {loading && <p className="text-center text-gray-400 py-12">Loading…</p>}

        {!loading && !schedule && (
          <div className="text-center text-gray-400 py-12">
            <p className="text-4xl mb-2">📅</p>
            <p>No schedule published for this month yet.</p>
          </div>
        )}

        {!loading && schedule && myShifts.length === 0 && (
          <div className="text-center text-gray-400 py-12">
            <p className="text-4xl mb-2">😴</p>
            <p>You have no shifts scheduled this month.</p>
          </div>
        )}

        {!loading && schedule && myShifts.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">{myShifts.length} shift{myShifts.length !== 1 ? 's' : ''} this month</p>
            {myShifts.map(shift => {
              const d = new Date(shift.date + 'T00:00:00');
              const conflict = shift.assignments.find(a => a.user_id === user.id)?.conflict;
              return (
                <div key={shift.id} className={`bg-white rounded-2xl border p-4 ${conflict ? 'border-red-200 bg-red-50' : 'border-gray-100'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold">{DAYS[d.getDay()]}, {MONTHS[d.getMonth()]} {d.getDate()}</p>
                      <p className="text-gray-600 text-sm">{shift.template_name}</p>
                      <p className="text-gray-500 text-sm">{shift.start_time} – {shift.end_time}</p>
                    </div>
                    {conflict ? (
                      <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">Conflict</span>
                    ) : (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">Scheduled</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
