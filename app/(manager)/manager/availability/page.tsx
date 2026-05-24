import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AvailabilityManagerClient from './AvailabilityManagerClient';

export default async function ManagerAvailabilityPage() {
  const session = await getSession();
  if (!session || session.role !== 'manager') redirect('/login');
  return <AvailabilityManagerClient manager={session} />;
}
