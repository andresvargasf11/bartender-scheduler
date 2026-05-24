import { NextRequest, NextResponse } from 'next/server';
import { dbGet, dbRun, initSchema } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'manager') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await initSchema();

  const { action, shift_id, user_id } = await req.json();

  if (action === 'add') {
    const shift = await dbGet<{ date: string; month: number; year: number }>(
      'SELECT ss.date, s.month, s.year FROM schedule_shifts ss JOIN schedules s ON ss.schedule_id = s.id WHERE ss.id = ?',
      [shift_id]
    );
    let conflict = 0;
    if (shift) {
      const avail = await dbGet<{ unavailable_dates: string }>(
        'SELECT unavailable_dates FROM availability WHERE user_id = ? AND year = ? AND month = ?',
        [user_id, shift.year, shift.month]
      );
      if (avail) {
        const dates: string[] = JSON.parse(avail.unavailable_dates);
        conflict = dates.includes(shift.date) ? 1 : 0;
      }
    }
    await dbRun(
      'INSERT OR IGNORE INTO shift_assignments (schedule_shift_id, user_id, conflict) VALUES (?,?,?)',
      [shift_id, user_id, conflict]
    );
  } else if (action === 'remove') {
    await dbRun('DELETE FROM shift_assignments WHERE schedule_shift_id = ? AND user_id = ?', [shift_id, user_id]);
  }

  return NextResponse.json({ ok: true });
}
