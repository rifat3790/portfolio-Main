import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyToken } from '@/lib/auth';
import Dashboard from './Dashboard';

export const metadata: Metadata = { title: 'Admin' };

export default async function AdminPage() {
  const token = (await cookies()).get('admin_token')?.value;
  if (!token || !verifyToken(token)?.isAdmin) redirect('/admin/login');
  return <Dashboard />;
}
