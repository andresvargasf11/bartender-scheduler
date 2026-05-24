'use client';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

interface Assignment { user_id: number; user_name: string; conflict: number; }
interface Shift {
  id: number; date: string; template_name: string;
  start_time: string; end_time: string; assignments: Assignment[];
}
interface Schedule { id: number; published: boolean; shifts: Shift[]; }
interface User { id: number; name: string; }

export default function ScheduleManagerClient({ manager }: { manager: { name: string; role: 'manager' | 'bartender' } }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [staff, setStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [editShift, setEditShift] = useState<Shift | null>(null);
  const [addUserId, setAddUserId] = useState('');

  async function loadSchedule() {
    setLoading(true);
    const r = await fetch(`/api/schedule?year=${year}&month=${month}`);
    setSchedule(await r.json());
    setLoading(false);
  }

  useEffect(() => { loadSchedule(); }, [year, month]);

  useEffect(() => {
    fetch('/api/manager/staff').then(r => r.json()).then((all: Array<User & { role: string }>) =>
      setStaff(all.filter(u => u.role === 'bartender'))
    );
  }, []);

  function changeMonth(delta: number) {
    let m = month + delta;
    let y = year;
    if (m > 12) { m = 1; y++; }
    if (m < 1) { m = 12; y--; }
    setMonth(m); setYear(y);
  }

  async function generate() {
    if (!confirm(`Generate schedule for ${MONTHS[month - 1]} ${year}? This will replace any existing schedule.`)) return;
    setGenerating(true);
    await fetch('/api/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year, month }),
    });
    await loadSchedule();
    setGenerating(false);
  }

  async function togglePublish() {
    if (!schedule) return;
    const publishing = !schedule.published;
    if (publishing && !confirm('Publish this schedule? Staff will be able to see it.')) return;
    await fetch('/api/schedule/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ year, month, published: publishing }),
    });
    loadSchedule();
  }

  async function removeFromShift(shiftId: number, userId: number) {
    await fetch('/api/schedule/shift', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'remove', shift_id: shiftId, user_id: userId }),
    });
    await loadSchedule();
    if (editShift) {
      const updated = schedule?.shifts.find(s => s.id === shiftId);
      setEditShift(updated ? { ...updated, assignments: updated.assignments.filter(a => a.user_id !== userId) } : null);
    }
  }

  async function addToShift(shiftId: number) {
    if (!addUserId) return;
    await fetch('/api/schedule/shift', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add', shift_id: shiftId, user_id: Number(addUserId) }),
    });
    setAddUserId('');
    await loadSchedule();
    const fresh = await fetch(`/api/schedule?year=${year}&month=${month}`).then(r => r.json());
    const freshShift = fresh?.shifts?.find((s: Shift) => s.id === shiftId);
    if (freshShift) setEditShift(freshShift);
  }

  // Group shifts by date
  const shiftsByDate: Record<string, Shift[]> = {};
  if (schedule) {
    for (const s of schedule.shifts) {
      if (!shiftsByDate[s.date]) shiftsByDate[s.date] = [];
      shiftsByDate[s.date].push(s);
    }
  }

  const hasConflicts = schedule?.shifts.some(s => s.assignments.some(a => a.conflict));

  return (
    <>
      <Nav role={manager.role} name={manager.name} />
      <main className="max-w-2xl mx-auto p-4">
        {/* Month navigation */}
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => changeMonth(-1)} className="p-2 rounded-lg hover:bg-gray-100 text-xl">‹</button>
          <h2 className="text-lg font-semibold">{MONTHS[month - 1]} {year}</h2>
          <button onClick={() => changeMonth(1)} className="p-2 rounded-lg hover:bg-gray-100 text-xl">›</button>
        </div>

        {/* Action bar */}
        <div className="flex gap-2 mb-4 flex-wrap">
          <button
            onClick={generate}
            disabled={generating}
            className="flex-1 bg-blue-600 text-white rounded-xl py-3 font-semibold text-sm hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {generating ? 'Generating…' : schedule ? '⟳ Regenerate' : '✦ Generate schedule'}
          </button>
          {schedule && (
            <button
              onClick={togglePublish}
              className={`flex-1 rounded-xl py-3 font-semibold text-sm transition ${
                schedule.published
                  ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {schedule.published ? 'Unpublish' : '✓ Publish to staff'}
            </button>
          )}
        </div>

        {schedule && (
          <div className="flex gap-2 mb-4 text-sm">
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${schedule.published ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
              {schedule.published ? 'Published — staff can see this' : 'Draft — not visible to staff'}
            </span>
            {hasConflicts && <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">⚠ Has conflicts</span>}
          </div>
        )}

        {loading && <p className="text-center text-gray-400 py-12">Loading…</p>}

        {!loading && !schedule && (
          <div className="text-center text-gray-400 py-12">
            <p className="text-4xl mb-2">📋</p>
            <p>No schedule yet for this month.</p>
            <p className="text-sm mt-1">Set up shift templates and rules first, then generate.</p>
          </div>
        )}

        {/* Schedule list */}
        {schedule && Object.keys(shiftsByDate).sort().map(date => {
          const d = new Date(date + 'T00:00:00');
          const dayShifts = shiftsByDate[date];
          return (
            <div key={date} className="mb-3">
              <p className="text-xs font-semibold text-gray-400 uppercase mb-1.5">
                {DAYS[d.getDay()]} {d.getMonth() + 1}/{d.getDate()}
              </p>
              {dayShifts.map(shift => (
                <div key={shift.id} className="bg-white border border-gray-100 rounded-2xl p-4 mb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="font-medium">{shift.template_name}</p>
                      <p className="text-sm text-gray-500">{shift.start_time} – {shift.end_time}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {shift.assignments.map(a => (
                          <span
                            key={a.user_id}
                            className={`text-xs px-2 py-1 rounded-full ${a.conflict ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}
                          >
                            {a.user_name}{a.conflict ? ' ⚠' : ''}
                          </span>
                        ))}
                        {shift.assignments.length === 0 && (
                          <span className="text-xs text-gray-400">No one assigned</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => setEditShift(editShift?.id === shift.id ? null : shift)}
                      className="ml-2 text-sm text-blue-600 hover:text-blue-800 px-2 py-1 rounded-lg hover:bg-blue-50 transition"
                    >
                      Edit
                    </button>
                  </div>

                  {editShift?.id === shift.id && (
                    <div className="mt-3 border-t pt-3 space-y-2">
                      <p className="text-sm font-medium">Edit staff for this shift</p>
                      {shift.assignments.map(a => (
                        <div key={a.user_id} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
                          <span className="text-sm">{a.user_name}</span>
                          <button
                            onClick={() => removeFromShift(shift.id, a.user_id)}
                            className="text-red-500 text-xs hover:text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <select
                          value={addUserId}
                          onChange={e => setAddUserId(e.target.value)}
                          className="flex-1 border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Add someone…</option>
                          {staff
                            .filter(s => !shift.assignments.some(a => a.user_id === s.id))
                            .map(s => <option key={s.id} value={s.id}>{s.name}</option>)
                          }
                        </select>
                        <button
                          onClick={() => addToShift(shift.id)}
                          disabled={!addUserId}
                          className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-40 hover:bg-blue-700 transition"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </main>
    </>
  );
}
