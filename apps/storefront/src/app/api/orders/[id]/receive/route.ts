import { NextResponse } from 'next/server';
import { db } from '@noir/shared/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const order = await db.markOrderReceivedByBuyer(id);
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Failed to update order' },
      { status: 500 }
    );
  }
}
