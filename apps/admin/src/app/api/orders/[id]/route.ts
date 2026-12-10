import { NextResponse } from 'next/server';
import { db } from '@noir/shared/server';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { id } = await context.params;
    const { action, reason } = (await req.json()) as {
      action: 'call' | 'confirm' | 'received' | 'reject';
      reason?: string;
    };

    let order = null;
    if (action === 'call') {
      order = await db.logCallAttempt(id);
    } else if (action === 'confirm') {
      order = await db.confirmOrder(id);
    } else if (action === 'received') {
      order = await db.markOrderAdminReceived(id);
    } else if (action === 'reject') {
      order = await db.rejectOrder(id, reason);
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Order update failed' },
      { status: 500 }
    );
  }
}
