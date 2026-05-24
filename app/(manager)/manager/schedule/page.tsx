import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import ScheduleManagerClient from './ScheduleManagerClient';

export default async function ManagerSchedulePage() {
  const session = await getSession();
  if (!session || session.role !== 'manager') redirect('/login');
  return <ScheduleManagerClient manager={session} />;
}
