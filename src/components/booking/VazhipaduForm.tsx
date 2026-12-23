'use client';
import { useMemo, useState } from 'react';
import { toast, Toaster } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { NAKSHATRAS, nakshatraLabel } from '@/lib/nakshatra';
import type { VazhipaduCategory } from '@/lib/vazhipadu';

const formSchema = z.object({
  devotee_name: z.string().min(2, 'Name is required').max(120),
  nakshatra:    z.string().min(1, 'Select a Nakshatra'),
  phone:        z.string().min(8, 'Enter a valid phone number').max(20),
  email:        z.string().email('Enter a valid email address'),
  city:         z.string().min(2, 'City is required').max(120),
  address:      z.string().min(5, 'Full address is required (for your receipt)').max(500),
});

type FormValues = z.infer<typeof formSchema>;

declare global {
  interface Window {
    Razorpay: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

interface Props {
  categories: VazhipaduCategory[];
}

export default function VazhipaduForm({ categories }: Props) {
  const [activeTab, setActiveTab] = useState(categories[0]?.key ?? '');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [step, setStep] = useState<'form' | 'paying' | 'done'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<{ id: string; ref: string; purpose: string; amount: number; name: string; emailSent: boolean } | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
  });

  const itemsById = useMemo(() => {
    const map = new Map<string, { name: string; amount: number }>();
    for (const cat of categories) for (const it of cat.items) map.set(it.id, it);
    return map;
  }, [categories]);

  const cartLines = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ id, qty, ...itemsById.get(id)! }))
    .filter((l) => l.name);

  const totalRupees = cartLines.reduce((sum, l) => sum + l.amount * l.qty, 0);

  function setQty(id: string, qty: number) {
    setCart((prev) => ({ ...prev, [id]: Math.max(0, Math.min(50, qty)) }));
  }

  async function onSubmit(values: FormValues) {
    if (cartLines.length === 0) {
      toast.error('Please select at least one Vazhipadu item');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/offerings/create', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          ...values,
          items: cartLines.map((l) => ({ id: l.id, qty: l.qty })),
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setStep('paying');

      const rzp = new window.Razorpay({
        key:         data.data.key,
        amount:      data.data.amount,
        currency:    data.data.currency,
        order_id:    data.data.order_id,
        name:        'Sree Pulikkal Vishwanagayakshi Temple',
        description: 'Vazhipadu Offering',
        prefill:     data.data.prefill,
        theme:       { color: '#7a1912' },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          await verifyPayment(data.data.offering_id, response);
        },
        modal: {
          ondismiss: () => {
            toast.warning('Payment cancelled.');
            setStep('form');
          },
        },
      });
      rzp.open();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not start payment. Please try again.');
      setStep('form');
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyPayment(
    offeringId: string,
    response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
  ) {
    try {
      const res = await fetch('/api/offerings/verify', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          offering_id:         offeringId,
          razorpay_order_id:   response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature:  response.razorpay_signature,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setReceipt({
        id:        data.data.offering_id,
        ref:       data.data.offering_ref,
        purpose:   data.data.purpose,
        amount:    data.data.amount,
        name:      data.data.devotee_name,
        emailSent: data.data.email_sent,
      });
      setStep('done');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Payment verification failed. Please contact the temple with your payment details.');
      setStep('form');
    }
  }

  if (step === 'done' && receipt) {
    return (
      <div className="offering-card offering-receipt">
        <Toaster richColors position="top-center" />
        <div className="offering-receipt-icon">🙏</div>
        <h3 className="offering-receipt-title">Thank you, {receipt.name}</h3>
        <p className="offering-receipt-lead">Your Vazhipadu offering has been received.</p>
        <div className="offering-receipt-table">
          <div className="offering-receipt-row"><span>Reference</span><span>{receipt.ref}</span></div>
          <div className="offering-receipt-row"><span>Offering</span><span>{receipt.purpose}</span></div>
          <div className="offering-receipt-row"><span>Amount</span><span>₹{(receipt.amount / 100).toLocaleString('en-IN')}</span></div>
        </div>
        <a
          href={`/api/offerings/${receipt.id}/receipt.pdf`}
          target="_blank"
          rel="noopener"
          className="btn-offering-receipt"
        >
          Download Receipt (PDF)
        </a>
        <p className="offering-receipt-note">
          {receipt.emailSent
            ? 'A confirmation email with your receipt attached has also been sent to you.'
            : "We couldn't send a confirmation email right now — please save this reference number or download the receipt above."}
        </p>
      </div>
    );
  }

  return (
    <div className="vazhipadu-booking">
      <Toaster richColors position="top-center" />

      {categories.length > 1 && <div className="vazhipadu-tabs" role="tablist">
        {categories.map((cat) => (
          <button
            key={cat.key}
            type="button"
            role="tab"
            aria-selected={activeTab === cat.key}
            className={`vazhipadu-tab${activeTab === cat.key ? ' vazhipadu-tab-active' : ''}`}
            onClick={() => setActiveTab(cat.key)}
          >
            {cat.title}
            {cat.subtitle && <span className="vazhipadu-tab-subtitle">{cat.subtitle}</span>}
          </button>
        ))}
      </div>}

      {categories.map((cat) => (
        <div
          key={cat.key}
          role={categories.length > 1 ? 'tabpanel' : undefined}
          hidden={activeTab !== cat.key}
          className="vazhipadu-item-list"
        >
          {cat.items.map((it) => {
            const qty = cart[it.id] ?? 0;
            return (
              <div key={it.id} className={`vazhipadu-item-row${qty > 0 ? ' vazhipadu-item-row-active' : ''}`}>
                <div className="vazhipadu-item-info">
                  <span className="vazhipadu-item-name">{it.name}</span>
                  {it.note && <span className="vazhipadu-item-note">{it.note}</span>}
                </div>
                <span className="vazhipadu-item-price">₹{it.amount.toLocaleString('en-IN')}</span>
                <div className="vazhipadu-item-stepper">
                  <button type="button" aria-label={`Decrease ${it.name}`} onClick={() => setQty(it.id, qty - 1)} disabled={qty === 0}>−</button>
                  <span>{qty}</span>
                  <button type="button" aria-label={`Increase ${it.name}`} onClick={() => setQty(it.id, qty + 1)}>+</button>
                </div>
              </div>
            );
          })}
        </div>
      ))}

      <div className="vazhipadu-cart">
        <h3 className="vazhipadu-cart-heading">Your Vazhipadu Selection</h3>
        {cartLines.length === 0 ? (
          <p className="vazhipadu-cart-empty">No items selected yet. Choose items above to add them to your Vazhipadu.</p>
        ) : (
          <>
            <div className="vazhipadu-cart-lines">
              {cartLines.map((l) => (
                <div key={l.id} className="vazhipadu-cart-line">
                  <span>{l.name}{l.qty > 1 ? ` × ${l.qty}` : ''}</span>
                  <span>₹{(l.amount * l.qty).toLocaleString('en-IN')}</span>
                  <button type="button" className="vazhipadu-cart-remove" aria-label={`Remove ${l.name}`} onClick={() => setQty(l.id, 0)}>✕</button>
                </div>
              ))}
            </div>
            <div className="vazhipadu-cart-total">
              <span>Total</span>
              <span>₹{totalRupees.toLocaleString('en-IN')}</span>
            </div>
          </>
        )}
      </div>

      <div className="offering-card vazhipadu-form-card">
        <form onSubmit={handleSubmit(onSubmit)} className="offering-form-grid">
          <div className="offering-field">
            <label className="offering-label">Full Name <span className="offering-required">*</span></label>
            <input
              {...register('devotee_name')}
              placeholder="Full name for sankalpa"
              className="offering-control"
            />
            {errors.devotee_name && <p className="offering-error">{errors.devotee_name.message}</p>}
          </div>

          <div className="offering-field">
            <label className="offering-label">Nakshatra (Birth Star) <span className="offering-required">*</span></label>
            <select
              {...register('nakshatra')}
              className="offering-control offering-select"
              defaultValue=""
            >
              <option value="">— Select Nakshatra —</option>
              {NAKSHATRAS.map(n => (
                <option key={n.key} value={n.key}>{nakshatraLabel(n)}</option>
              ))}
            </select>
            {errors.nakshatra && <p className="offering-error">{errors.nakshatra.message}</p>}
          </div>

          <div className="offering-row">
            <div className="offering-field">
              <label className="offering-label">Phone <span className="offering-required">*</span></label>
              <input
                {...register('phone')}
                placeholder="+91 98765 43210"
                className="offering-control"
              />
              {errors.phone && <p className="offering-error">{errors.phone.message}</p>}
            </div>
            <div className="offering-field">
              <label className="offering-label">Email <span className="offering-required">*</span></label>
              <input
                {...register('email')}
                type="email"
                placeholder="you@example.com"
                className="offering-control"
              />
              {errors.email && <p className="offering-error">{errors.email.message}</p>}
            </div>
          </div>

          <div className="offering-field">
            <label className="offering-label">City / Location <span className="offering-required">*</span></label>
            <input
              {...register('city')}
              placeholder="City"
              className="offering-control"
            />
            {errors.city && <p className="offering-error">{errors.city.message}</p>}
          </div>

          <div className="offering-field">
            <label className="offering-label">Full Address <span className="offering-required">*</span></label>
            <textarea
              {...register('address')}
              rows={2}
              placeholder="For your payment receipt"
              className="offering-control offering-textarea"
            />
            {errors.address && <p className="offering-error">{errors.address.message}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting || step === 'paying' || cartLines.length === 0}
            className="btn-offering-submit"
          >
            {submitting || step === 'paying' ? 'Opening Payment…' : `Pay ₹${totalRupees.toLocaleString('en-IN')}`}
          </button>
        </form>
      </div>
    </div>
  );
}
