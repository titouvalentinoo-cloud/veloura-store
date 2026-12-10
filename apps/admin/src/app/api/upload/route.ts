import { NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getSupabaseClient, isSupabaseConfigured } from '@noir/shared/server';
import { isAdminAuthenticated } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const ext = path.extname(file.name) || '.png';
    const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;

    if (isSupabaseConfigured()) {
      const sb = getSupabaseClient();
      const { error } = await sb.storage
        .from('product-images')
        .upload(fileName, buffer, { contentType: file.type, upsert: true });
      if (error) throw error;
      const { data } = sb.storage.from('product-images').getPublicUrl(fileName);
      return NextResponse.json({ url: data.publicUrl });
    }

    // Local synchronized storage: save to both admin and storefront public/uploads
    const adminDir = path.join(process.cwd(), 'public', 'uploads');
    const storefrontDir = path.resolve(
      process.cwd(),
      '..',
      'storefront',
      'public',
      'uploads'
    );

    for (const dir of [adminDir, storefrontDir]) {
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, fileName), buffer);
    }

    return NextResponse.json({ url: `/uploads/${fileName}` });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || 'Upload failed' },
      { status: 500 }
    );
  }
}
