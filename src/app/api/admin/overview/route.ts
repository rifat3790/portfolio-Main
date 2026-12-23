import { loadOverview } from '@/lib/admin-data';
import { adminRoute } from '@/lib/api';

export const GET = adminRoute(loadOverview);
