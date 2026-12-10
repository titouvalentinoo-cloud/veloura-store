import { NextResponse } from 'next/server';
import { db } from '@noir/shared/server';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const [kpis, orders, products, blacklist, settings] = await Promise.all([
      db.getAdminKPIs(),
      db.getAllOrders(),
      db.getProducts(true),
      db.getBlacklist(),
      db.getSettings(),
    ]);
    return NextResponse.json({ kpis, orders, products, blacklist, settings });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Failed to load dashboard' },
      { status: 500 }
    );
  }
}
