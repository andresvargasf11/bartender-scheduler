import { NextRequest, NextResponse } from 'next/server';
import { dbRun, initSchema } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'manager') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await initSchema();
  const { year, month, published } = await req.json();
  await dbRun('UPDATE schedules SET published = ? WHERE year = ? AND month = ?', [published ? 1 : 0, year, month]);
  return NextResponse.json({ ok: true });
}
