import { NextResponse } from 'next/server';
import { CreateOrderInput } from '@noir/shared';
import { db } from '@noir/shared/server';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone') || '';
    if (!phone.trim()) {
      return NextResponse.json({ orders: [] });
    }
    const orders = await db.getOrdersByPhone(phone);
    return NextResponse.json({ orders });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as CreateOrderInput;
    if (
      !body.first_name?.trim() ||
      !body.last_name?.trim() ||
      !body.phone?.trim() ||
      !body.wilaya_code ||
      !body.baladiya?.trim() ||
      !body.items?.length
    ) {
      return NextResponse.json(
        { error: 'Missing required order fields' },
        { status: 400 }
      );
    }

    const order = await db.createOrder(body);
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Failed to create order' },
      { status: 400 }
    );
  }
}
