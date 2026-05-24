import { NextRequest, NextResponse } from 'next/server';
import { dbGet, dbRun, initSchema } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await initSchema();

  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get('year'));
  const month = Number(searchParams.get('month'));

  const row = await dbGet<{ unavailable_dates: string }>(
    'SELECT unavailable_dates FROM availability WHERE user_id = ? AND year = ? AND month = ?',
    [session.id, year, month]
  );

  return NextResponse.json({ unavailable_dates: row ? JSON.parse(row.unavailable_dates) : [] });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await initSchema();

  const { year, month, unavailable_dates } = await req.json();
  await dbRun(`
    INSERT INTO availability (user_id, year, month, unavailable_dates)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, year, month) DO UPDATE SET unavailable_dates = excluded.unavailable_dates, submitted_at = datetime('now')
  `, [session.id, year, month, JSON.stringify(unavailable_dates)]);

  return NextResponse.json({ ok: true });
}
