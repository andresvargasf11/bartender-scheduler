import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AvailabilityClient from './AvailabilityClient';

export default async function AvailabilityPage() {
  const session = await getSession();
  if (!session) redirect('/login');
  return <AvailabilityClient user={session} />;
}
