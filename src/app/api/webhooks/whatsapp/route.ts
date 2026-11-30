import { NextResponse } from 'next/server';
import { getPublicBundle } from '@/lib/dataStore';

export async function POST(request: Request) {
  try {
    const expectedSecret = process.env.AUTOMATION_WEBHOOK_SECRET;
    if (expectedSecret) {
      const provided = request.headers.get('x-webhook-secret') || '';
      if (provided !== expectedSecret) {
        return NextResponse.json({ ok: false, error: 'Unauthorized webhook caller' }, { status: 401 });
      }
    }

    const body = (await request.json()) as { text?: string; selection?: string };
    const input = String(body.selection || body.text || '').trim().toLowerCase();
    const { settings, countries } = await getPublicBundle();
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

    // Dynamically match either menu number (1..N) or destination name/slug from live Google Sheet Countries
    const numericIndex = /^\d+$/.test(input) ? Number(input) - 1 : -1;
    const matched =
      (numericIndex >= 0 && numericIndex < countries.length
        ? countries[numericIndex]
        : countries.find(
            (c) =>
              input.length >= 2 &&
              (c.slug.toLowerCase().includes(input) ||
                c.name_en.toLowerCase().includes(input) ||
                c.name_bn.toLowerCase().includes(input) ||
                c.region.toLowerCase().includes(input))
          )) || null;

    if (matched) {
      const encodedName = encodeURIComponent(matched.name_en);
      return NextResponse.json({
        ok: true,
        selection: String(countries.indexOf(matched) + 1),
        country: matched.name_en,
        reply: `${settings.company_name} — ${matched.name_en} Desk:\n• Visas: ${matched.visa_types}\n• Processing: ${matched.processing_time}\n• Intakes: ${matched.intake_months}\n• Full guide & ${matched.faqs.length} FAQs: ${siteUrl}/countries/${matched.slug}\n• Free Assessment: ${siteUrl}/apply?country=${encodedName}`,
      });
    }

    const menuLines =
      countries.length > 0
        ? countries
            .slice(0, 8)
            .map((c, idx) => `${idx + 1}. ${c.name_en} (${siteUrl}/countries/${c.slug})`)
            .join('\n')
        : `Apply for Free Assessment: ${siteUrl}/apply`;

    return NextResponse.json({
      ok: true,
      selection: 'menu',
      reply: `${settings.company_name}\n${settings.whatsapp_menu_intro}\n\n${menuLines}\n\nTrack existing file: ${siteUrl}/track`,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid webhook payload.' }, { status: 400 });
  }
}
