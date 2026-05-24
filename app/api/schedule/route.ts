import { NextRequest, NextResponse } from 'next/server';
import { dbGet, dbAll, dbRun, dbBatch, initSchema } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { generateSchedule } from '@/lib/scheduler';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await initSchema();

  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get('year'));
  const month = Number(searchParams.get('month'));

  const schedule = await dbGet<{ id: number; published: number }>(
    'SELECT * FROM schedules WHERE year = ? AND month = ?', [year, month]
  );
  if (!schedule) return NextResponse.json(null);
  if (session.role !== 'manager' && !schedule.published) return NextResponse.json(null);

  const shifts = await dbAll<{ id: number; date: string; template_name: string; start_time: string; end_time: string }>(`
    SELECT ss.*, st.name as template_name
    FROM schedule_shifts ss
    JOIN shift_templates st ON ss.shift_template_id = st.id
    WHERE ss.schedule_id = ?
    ORDER BY ss.date, ss.start_time
  `, [schedule.id]);

  const assignments = shifts.length
    ? await dbAll<{ schedule_shift_id: number; user_id: number; user_name: string; conflict: number }>(`
        SELECT sa.*, u.name as user_name
        FROM shift_assignments sa
        JOIN users u ON sa.user_id = u.id
        WHERE sa.schedule_shift_id IN (${shifts.map(() => '?').join(',')})
      `, shifts.map(s => s.id))
    : [];

  const assignMap: Record<number, typeof assignments> = {};
  for (const a of assignments) {
    if (!assignMap[a.schedule_shift_id]) assignMap[a.schedule_shift_id] = [];
    assignMap[a.schedule_shift_id].push(a);
  }

  return NextResponse.json({
    id: schedule.id,
    published: !!schedule.published,
    shifts: shifts.map(s => ({ ...s, assignments: assignMap[s.id] || [] })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'manager') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await initSchema();

  const { year, month } = await req.json();

  // Delete existing schedule
  const existing = await dbGet<{ id: number }>('SELECT id FROM schedules WHERE year = ? AND month = ?', [year, month]);
  if (existing) await dbRun('DELETE FROM schedules WHERE id = ?', [existing.id]);

  const r = await dbRun('INSERT INTO schedules (year, month) VALUES (?, ?)', [year, month]);
  const scheduleId = r.lastInsertRowid;

  const shiftData = await generateSchedule(year, month);

  // Insert all shifts and assignments in batches
  for (const shift of shiftData) {
    const sr = await dbRun(
      'INSERT INTO schedule_shifts (schedule_id, date, shift_template_id, start_time, end_time) VALUES (?,?,?,?,?)',
      [scheduleId, shift.date, shift.templateId, shift.startTime, shift.endTime]
    );
    if (shift.assignedUsers.length > 0) {
      await dbBatch(shift.assignedUsers.map(a => ({
        sql: 'INSERT OR IGNORE INTO shift_assignments (schedule_shift_id, user_id, conflict) VALUES (?,?,?)',
        args: [sr.lastInsertRowid, a.userId, a.conflict ? 1 : 0],
      })));
    }
  }

  return NextResponse.json({ ok: true, scheduleId });
}
