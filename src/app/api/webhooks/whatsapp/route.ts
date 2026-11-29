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

    const lookup = (slug: string) => countries.find((c) => c.slug === slug);

    if (input === '1' || input.includes('korea')) {
      const kr = lookup('south-korea');
      return NextResponse.json({
        ok: true,
        selection: '1',
        country: 'South Korea',
        reply: `${settings.company_name} — South Korea Desk:\n• Visas: ${kr?.visa_types || 'D-2 / D-4 / E-7'}\n• Processing: ${kr?.processing_time || '4–8 weeks'}\n• Full guide & 10 FAQs: ${siteUrl}/countries/south-korea\n• Free Assessment: ${siteUrl}/apply?country=South%20Korea`,
      });
    }

    if (input === '2' || input.includes('europe') || input.includes('germany')) {
      const eu = lookup('europe');
      return NextResponse.json({
        ok: true,
        selection: '2',
        country: 'Europe (Schengen)',
        reply: `${settings.company_name} — Europe Desk:\n• Visas: ${eu?.visa_types || 'Germany Opportunity Card / EU Blue Card / Study'}\n• Processing: ${eu?.processing_time || '6–12 weeks'}\n• Full guide & 10 FAQs: ${siteUrl}/countries/europe\n• Free Assessment: ${siteUrl}/apply?country=Europe%20(Schengen)`,
      });
    }

    if (input === '3' || input.includes('uk') || input.includes('united kingdom')) {
      const uk = lookup('united-kingdom');
      return NextResponse.json({
        ok: true,
        selection: '3',
        country: 'United Kingdom',
        reply: `${settings.company_name} — UK Desk:\n• Visas: ${uk?.visa_types || 'Student Route / Skilled Worker'}\n• Processing: ${uk?.processing_time || '3–5 weeks'}\n• Full guide & 10 FAQs: ${siteUrl}/countries/united-kingdom\n• Free Assessment: ${siteUrl}/apply?country=United%20Kingdom`,
      });
    }

    return NextResponse.json({
      ok: true,
      selection: 'menu',
      reply: `${settings.company_name}\n${settings.whatsapp_menu_intro}\n\n1. South Korea (${siteUrl}/countries/south-korea)\n2. Europe (${siteUrl}/countries/europe)\n3. UK (${siteUrl}/countries/united-kingdom)\n\nTrack existing file: ${siteUrl}/track`,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid webhook payload.' }, { status: 400 });
  }
}
