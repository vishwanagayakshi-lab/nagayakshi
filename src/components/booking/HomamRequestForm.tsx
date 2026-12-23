'use client';
import { useState } from 'react';
import { toast, Toaster } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { NAKSHATRAS, nakshatraLabel } from '@/lib/nakshatra';
import {
  REQUEST_CHOICES, REQUEST_GROUPS, INTEREST_CHOICES, OTHER_CHOICE, type PoojaChoice,
} from '@/lib/homams';

type Mode = 'request' | 'interest';

const formSchema = z.object({
  devotee_name:   z.string().min(2, 'Name is required').max(120),
  nakshatra:      z.string().min(1, 'Select a Nakshatra'),
  phone:          z.string().min(8, 'Enter a valid phone number').max(20),
  email:          z.string().email('Enter a valid email address'),
  city:           z.string().max(120).optional().or(z.literal('')),
  preferred_date: z.string().optional().or(z.literal('')),
  message:        z.string().max(1000).optional().or(z.literal('')),
});

type FormValues = z.infer<typeof formSchema>;

interface Props {
  defaultHomam?: string;
  defaultMode?: string;
}

// Preferred month (the temple confirms the exact date). Stored as the 1st of the month.
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function upcomingMonths(count = 18): { value: string; label: string }[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const m = d.getMonth() + 1;
    return { value: `${d.getFullYear()}-${String(m).padStart(2, '0')}-01`, label: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}` };
  });
}

const MODES: { key: Mode; icon: string; title: string; desc: string }[] = [
  { key: 'request', icon: '🪔', title: 'Request a Pooja', desc: 'Choose one or more homams and poojas.' },
  { key: 'interest', icon: '📅', title: 'Special Events', desc: 'Register interest for annual events like Navagraha, Guruthi and Kala Sarpa Bali.' },
];

export default function HomamRequestForm({ defaultHomam = '', defaultMode = '' }: Props) {
  // The visitor chooses one of the two at the start; a link naming a pooja/event or ?type= preselects it.
  const inRequest = REQUEST_CHOICES.some((c) => c.name === defaultHomam);
  const inInterest = INTEREST_CHOICES.some((c) => c.name === defaultHomam);
  const initialMode: Mode | null =
    inInterest || defaultMode === 'interest' ? 'interest'
    : inRequest || defaultMode === 'request' ? 'request'
    : null;

  const [mode, setMode]             = useState<Mode | null>(initialMode);
  const [selected, setSelected]     = useState<string[]>(inRequest || inInterest ? [defaultHomam] : []);
  const [otherText, setOtherText]   = useState('');
  const [pickError, setPickError]   = useState('');
  const [step, setStep]             = useState<'form' | 'done'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [requestRef, setRequestRef] = useState('');
  const [submitted, setSubmitted]   = useState<string[]>([]);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
  });

  const choices: PoojaChoice[] = mode === 'interest' ? INTEREST_CHOICES : REQUEST_CHOICES;
  const otherOn = mode === 'request' && selected.includes(OTHER_CHOICE);

  function chooseMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setSelected([]);
    setPickError('');
    setValue('preferred_date', '');
  }

  function toggle(name: string) {
    setPickError('');
    setSelected((cur) => (cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name]));
  }

  function checkPicks(): boolean {
    if (!selected.length) {
      setPickError(mode === 'interest' ? 'Please choose at least one special event.' : 'Please choose at least one pooja.');
      document.getElementById('preq-picks')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    if (otherOn && otherText.trim().length < 5) {
      setPickError('Please describe your request.');
      document.getElementById('preq-other')?.focus();
      return false;
    }
    return true;
  }

  async function onSubmit(values: FormValues) {
    if (!checkPicks()) return;
    setSubmitting(true);
    try {
      const names = selected.join(', ');
      const details = [
        otherOn ? `Other request: ${otherText.trim()}` : '',
        values.message?.trim() ?? '',
      ].filter(Boolean).join('\n\n');
      const res = await fetch('/api/homam-requests/create', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          ...values,
          homam_type:     names,
          request_kind:   mode,
          preferred_date: mode === 'interest' ? '' : values.preferred_date,
          message:        details,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setRequestRef(data.data.request_ref);
      setSubmitted(selected);
      setStep('done');
      window.scrollTo({ top: document.querySelector('.form-section')?.getBoundingClientRect().top! + window.scrollY - 80, behavior: 'smooth' });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 'done') {
    return (
      <div className="offering-card offering-receipt">
        <Toaster richColors position="top-center" />
        <div className="offering-receipt-icon">🙏</div>
        <h3 className="offering-receipt-title">Thank you</h3>
        <p className="offering-receipt-lead">
          {mode === 'interest'
            ? 'Your interest has been registered. We will inform you by email once the date is scheduled.'
            : 'Your request has been received. Our team will contact you shortly.'}
        </p>
        <ul className="preq-done-list">
          {submitted.map((n) => <li key={n}>{n === OTHER_CHOICE ? 'Other request' : n}</li>)}
        </ul>
        <div className="offering-receipt-table">
          <div className="offering-receipt-row"><span>Reference</span><span>{requestRef}</span></div>
        </div>
        <p className="offering-receipt-note">
          Please save this reference number for any follow-up. You can also reach us directly at +91 99463 73522.
        </p>
      </div>
    );
  }

  return (
    <div className="offering-card preq-card">
      <Toaster richColors position="top-center" />

      {/* Step 1 — what kind of request */}
      <div className="preq-step">
        <div className="preq-step-head"><span className="preq-step-num">1</span><h3>What would you like to do?</h3></div>
        <div className="preq-modes" role="radiogroup" aria-label="Type of request">
          {MODES.map((m) => (
            <button key={m.key} type="button" role="radio" aria-checked={mode === m.key}
              className={`preq-mode${mode === m.key ? ' is-active' : ''}`} onClick={() => chooseMode(m.key)}>
              <span className="preq-mode-icon" aria-hidden="true">{m.icon}</span>
              <span className="preq-mode-text">
                <strong>{m.title}</strong>
                <span>{m.desc}</span>
              </span>
              <span className="preq-radio" aria-hidden="true" />
            </button>
          ))}
        </div>
        {!mode && <p className="preq-choose">Choose one to continue.</p>}
      </div>

      {mode && <>
        {/* Step 2 — which poojas */}
        <div className="preq-step" id="preq-picks">
          <div className="preq-step-head">
            <span className="preq-step-num">2</span>
            <h3>{mode === 'interest' ? 'Choose the special events' : 'Choose your poojas'}</h3>
            <span className={`preq-count${selected.length ? ' has' : ''}`}>
              {selected.length ? `${selected.length} selected` : 'Select one or more'}
            </span>
          </div>

          {mode === 'interest' && (
            <p className="preq-note">
              These are held once or twice a year. Register your interest, and when the temple
              schedules the event, we will inform you by email.
            </p>
          )}

          {(mode === 'request' ? REQUEST_GROUPS : [null]).map((g) => {
            const list = g ? choices.filter((c) => c.group === g) : choices;
            return (
              <div className="preq-group" key={g ?? 'all'}>
                {g && <h4 className="preq-group-title">{g}</h4>}
                <div className="preq-grid">
                  {list.map((c) => {
                    const on = selected.includes(c.name);
                    return (
                      <button key={c.name} type="button" role="checkbox" aria-checked={on}
                        className={`preq-tile${on ? ' is-on' : ''}`} onClick={() => toggle(c.name)}>
                        <span className="preq-check" aria-hidden="true">{on ? '✓' : ''}</span>
                        <span className="preq-tile-text">
                          <strong>{c.name}</strong>
                          <span>{c.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {mode === 'request' && (
            <div className="preq-group">
              <h4 className="preq-group-title">Not in the list?</h4>
              <div className="preq-grid">
                <button type="button" role="checkbox" aria-checked={otherOn}
                  className={`preq-tile preq-tile-other${otherOn ? ' is-on' : ''}`} onClick={() => toggle(OTHER_CHOICE)}>
                  <span className="preq-check" aria-hidden="true">{otherOn ? '✓' : '+'}</span>
                  <span className="preq-tile-text">
                    <strong>Something else?</strong>
                    <span>Not in the list or not sure — describe your request</span>
                  </span>
                </button>
              </div>
            </div>
          )}

          {otherOn && (
            <div className="offering-field preq-other">
              <label className="offering-label" htmlFor="preq-other">
                Describe your request <span className="offering-required">*</span>
              </label>
              <textarea
                id="preq-other"
                rows={4}
                maxLength={1000}
                value={otherText}
                onChange={(e) => { setOtherText(e.target.value); setPickError(''); }}
                placeholder="Tell us which pooja or homam you would like, the purpose, and anything else we should know."
                className="offering-control offering-textarea"
              />
            </div>
          )}

          {pickError && <p className="offering-error preq-pick-error">{pickError}</p>}
        </div>

        {/* Step 3 — devotee details */}
        <form onSubmit={handleSubmit(onSubmit, () => { checkPicks(); })} className="preq-step preq-details">
          <div className="preq-step-head"><span className="preq-step-num">3</span><h3>Your details</h3></div>

          <div className="offering-row">
            <div className="offering-field">
              <label className="offering-label">Full Name <span className="offering-required">*</span></label>
              <input {...register('devotee_name')} placeholder="Full name" className="offering-control" autoComplete="name" />
              {errors.devotee_name && <p className="offering-error">{errors.devotee_name.message}</p>}
            </div>
            <div className="offering-field">
              <label className="offering-label">Nakshatra (Birth Star) <span className="offering-required">*</span></label>
              <select {...register('nakshatra')} className="offering-control offering-select" defaultValue="">
                <option value="">— Select Nakshatra —</option>
                {NAKSHATRAS.map((n) => (
                  <option key={n.key} value={n.key}>{nakshatraLabel(n)}</option>
                ))}
              </select>
              {errors.nakshatra && <p className="offering-error">{errors.nakshatra.message}</p>}
            </div>
          </div>

          <div className="offering-row">
            <div className="offering-field">
              <label className="offering-label">Phone <span className="offering-required">*</span></label>
              <input {...register('phone')} type="tel" placeholder="+91 98765 43210" className="offering-control" autoComplete="tel" />
              {errors.phone && <p className="offering-error">{errors.phone.message}</p>}
            </div>
            <div className="offering-field">
              <label className="offering-label">Email <span className="offering-required">*</span></label>
              <input {...register('email')} type="email" placeholder="you@example.com" className="offering-control" autoComplete="email" />
              {errors.email && <p className="offering-error">{errors.email.message}</p>}
            </div>
          </div>

          <div className={mode === 'request' ? 'offering-row' : 'preq-single'}>
            <div className="offering-field">
              <label className="offering-label">City / Location</label>
              <input {...register('city')} placeholder="City" className="offering-control" autoComplete="address-level2" />
            </div>
            {mode === 'request' && (
              <div className="offering-field">
                <label className="offering-label">Preferred Month</label>
                <select {...register('preferred_date')} className="offering-control offering-select" defaultValue="">
                  <option value="">— Any month —</option>
                  {upcomingMonths().map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
                <p className="preq-hint">The temple will confirm the exact date with you.</p>
              </div>
            )}
          </div>

          <div className="offering-field">
            <label className="offering-label">Additional Details</label>
            <textarea
              {...register('message')}
              rows={3}
              placeholder="Names of family members to include, any specific requirements, etc. (optional)"
              className="offering-control offering-textarea"
            />
          </div>

          {selected.length > 0 && (
            <div className="preq-summary">
              <span className="preq-summary-label">{mode === 'interest' ? 'Registering interest for' : 'You are requesting'}</span>
              <div className="preq-chips">
                {selected.map((n) => (
                  <button key={n} type="button" className="preq-chip" onClick={() => toggle(n)} aria-label={`Remove ${n}`}>
                    {n === OTHER_CHOICE ? 'Other request' : n} <span aria-hidden="true">×</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-offering-submit">
            {submitting
              ? 'Submitting…'
              : mode === 'interest'
                ? 'Register Interest'
                : selected.length > 1 ? `Submit Request (${selected.length} poojas)` : 'Submit Request'}
          </button>
        </form>
      </>}
    </div>
  );
}
