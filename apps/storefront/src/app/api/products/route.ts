import { NextResponse } from 'next/server';
import { db } from '@noir/shared/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [products, settings] = await Promise.all([
      db.getProducts(false),
      db.getSettings(),
    ]);
    return NextResponse.json({ products, settings });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Failed to load catalog' },
      { status: 500 }
    );
  }
}
