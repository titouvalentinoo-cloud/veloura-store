import { NextResponse } from 'next/server';
import { db } from '@noir/shared/server';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const patch = await req.json();
    const settings = await db.updateSettings(patch);
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Failed to update settings' },
      { status: 400 }
    );
  }
}
