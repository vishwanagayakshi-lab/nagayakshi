import type { APIRoute } from 'astro';
import { createAdminClient } from '@/lib/supabase/server';
import { createRazorpayOrder } from '@/lib/razorpay';
import { VAZHIPADU_ITEMS_BY_ID } from '@/lib/vazhipadu';
import { z } from 'zod';

export const prerender = false;

const devoteeFields = z.object({
  devotee_name: z.string().trim().min(2, 'Name is required').max(120),
  nakshatra:    z.string().trim().min(1, 'Select a Nakshatra'),
  phone:        z.string().trim().min(8, 'Enter a valid phone number').max(20),
  email:        z.string().trim().email('Enter a valid email address'),
  city:         z.string().trim().min(2, 'City is required').max(120),
  address:      z.string().trim().min(5, 'Full address is required').max(500),
});

// Single-purpose offerings (Utsav poojas, general donations): client states
// the amount directly.
const simpleSchema = devoteeFields.extend({
  purpose: z.string().trim().min(2).max(200),
  amount:  z.number().int().min(1, 'Minimum amount is ₹1'), // rupees
});

// Itemized Vazhipadu cart: client sends item ids + quantities only. The price
// is always resolved server-side from the canonical list — never trust a
// client-submitted amount for named items.
const cartSchema = devoteeFields.extend({
  items: z.array(z.object({
    id:  z.string().trim().min(1),
    qty: z.number().int().min(1).max(50),
  })).min(1, 'Select at least one Vazhipadu item').max(100),
});

const schema = z.union([cartSchema, simpleSchema]);

function generateOfferingRef(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6);
  return `OFR-${date}-${rand}`;
}

function resolveCart(items: { id: string; qty: number }[]) {
  const resolved = items.map(({ id, qty }) => {
    const canonical = VAZHIPADU_ITEMS_BY_ID.get(id);
    if (!canonical) throw new Error(`Unknown Vazhipadu item: ${id}`);
    return { id, name: canonical.name, unit_amount: canonical.amount, qty };
  });
  const amountRupees = resolved.reduce((sum, r) => sum + r.unit_amount * r.qty, 0);
  const purpose = `Vazhipadu — ${resolved
    .map((r) => (r.qty > 1 ? `${r.name} ×${r.qty}` : r.name))
    .join(', ')}`.slice(0, 1800);
  return { items: resolved, amountRupees, purpose };
}

export const POST: APIRoute = async (context) => {
  try {
    const body = schema.parse(await context.request.json());
    const admin = createAdminClient();
    const offeringRef = generateOfferingRef();

    let cart: ReturnType<typeof resolveCart> | null = null;
    if ('items' in body) {
      try {
        cart = resolveCart(body.items);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Invalid Vazhipadu selection';
        return Response.json({ success: false, error: message }, { status: 422 });
      }
    }
    const purpose = cart ? cart.purpose : (body as { purpose: string }).purpose;
    const amountPaise = (cart ? cart.amountRupees : (body as { amount: number }).amount) * 100;

    const { data: offering, error: insertErr } = await admin
      .from('offerings')
      .insert({
        offering_ref:  offeringRef,
        devotee_name:  body.devotee_name,
        nakshatra:     body.nakshatra,
        phone:         body.phone,
        email:         body.email,
        city:          body.city,
        address:       body.address,
        purpose:       purpose,
        amount:        amountPaise,
        items:         cart?.items ?? null,
        status:        'pending',
      })
      .select()
      .single();

    if (insertErr || !offering) {
      console.error('offerings insert failed', insertErr);
      return Response.json({ success: false, error: `Database error: ${insertErr?.message ?? 'offering not created'}` }, { status: 500 });
    }

    const order = await createRazorpayOrder({
      amount:   amountPaise,
      currency: 'INR',
      receipt:  offeringRef,
      notes:    {
        offering_id: offering.id,
        purpose:     purpose,
        phone:       body.phone,
      },
    });

    await admin
      .from('offerings')
      .update({ razorpay_order_id: order.id, status: 'payment_init' })
      .eq('id', offering.id);

    return Response.json({
      success: true,
      data: {
        offering_id:  offering.id,
        offering_ref: offeringRef,
        order_id:     order.id,
        amount:       order.amount,
        currency:     order.currency,
        key:          import.meta.env.PUBLIC_RAZORPAY_KEY_ID,
        prefill:      { name: body.devotee_name, contact: body.phone, email: body.email },
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return Response.json({ success: false, error: err.issues[0].message }, { status: 422 });
    }
    console.error('offerings/create error', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return Response.json({ success: false, error: `Payment gateway error: ${message}` }, { status: 500 });
  }
};
