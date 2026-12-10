import { NextResponse } from 'next/server';
import { db } from '@noir/shared/server';
import {
  ADMIN_COOKIE_NAME,
  isAdminAuthenticated,
  signSessionToken,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: Request) {
  try {
    const { pin } = (await req.json()) as { pin?: string };
    const settings = await db.getSettings();
    if (!pin || pin.trim() !== settings.owner_pin) {
      return NextResponse.json(
        { error: 'Code PIN incorrect' },
        { status: 401 }
      );
    }

    const token = signSessionToken();
    const res = NextResponse.json({ authenticated: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Auth error' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
