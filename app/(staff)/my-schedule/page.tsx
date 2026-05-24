import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import MyScheduleClient from './MyScheduleClient';

export default async function MySchedulePage() {
  const session = await getSession();
  if (!session) redirect('/login');
  return <MyScheduleClient user={session} />;
}
