import { NextResponse } from 'next/server';
import { db } from '@noir/shared/server';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const [product, allProducts, settings] = await Promise.all([
      db.getProductBySlug(slug),
      db.getProducts(false),
      db.getSettings(),
    ]);

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const related = allProducts
      .filter((p) => p.id !== product.id)
      .slice(0, 4);

    return NextResponse.json({ product, related, settings });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Failed to load product' },
      { status: 500 }
    );
  }
}
