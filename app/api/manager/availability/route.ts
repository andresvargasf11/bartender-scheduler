import { NextRequest, NextResponse } from 'next/server';
import { dbAll, initSchema } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== 'manager') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await initSchema();

  const { searchParams } = new URL(req.url);
  const year = Number(searchParams.get('year'));
  const month = Number(searchParams.get('month'));

  const rows = await dbAll(`
    SELECT a.*, u.name as user_name
    FROM availability a
    JOIN users u ON a.user_id = u.id
    WHERE a.year = ? AND a.month = ?
    ORDER BY u.name
  `, [year, month]);

  return NextResponse.json(rows);
}
