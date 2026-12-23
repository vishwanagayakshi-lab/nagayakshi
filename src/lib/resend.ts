import { isInterest, INTEREST_SUFFIX } from './homams';
const SUPPORT_EMAIL = 'vishwanagayakshi@gmail.com';

export async function sendOfferingConfirmationEmail(params: {
  to: string;
  name: string;
  offeringRef: string;
  purpose: string;
  amountPaise: number;
  paymentId: string;
  receiptPdf?: Buffer;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = import.meta.env.RESEND_API_KEY;
  const from = import.meta.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    console.error('RESEND_API_KEY / RESEND_FROM_EMAIL not configured; skipping email send');
    return { sent: false, error: 'Email not configured' };
  }

  const amount = `₹${(params.amountPaise / 100).toLocaleString('en-IN')}`;

  const html = `
    <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; color: #2d1810;">
      <h1 style="color: #7a1912; font-size: 22px;">Thank you, ${escapeHtml(params.name)}</h1>
      <p>Your offering to Sree Pulikkal Vishwanagayakshi Temple has been received.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr><td style="padding: 8px 0; color: #5e4334;">Reference</td><td style="padding: 8px 0; text-align: right; font-weight: bold;">${escapeHtml(params.offeringRef)}</td></tr>
        <tr style="border-top: 1px solid #dcbfa6;"><td style="padding: 8px 0; color: #5e4334;">Purpose</td><td style="padding: 8px 0; text-align: right;">${escapeHtml(params.purpose)}</td></tr>
        <tr style="border-top: 1px solid #dcbfa6;"><td style="padding: 8px 0; color: #5e4334;">Amount</td><td style="padding: 8px 0; text-align: right; font-weight: bold;">${amount}</td></tr>
        <tr style="border-top: 1px solid #dcbfa6;"><td style="padding: 8px 0; color: #5e4334;">Payment ID</td><td style="padding: 8px 0; text-align: right; font-size: 12px;">${escapeHtml(params.paymentId)}</td></tr>
      </table>
      <p style="color: #5e4334; font-size: 14px;">
        ${params.receiptPdf ? 'Your official receipt is attached as a PDF. ' : ''}For any questions, contact
        the temple at +91 99463 73522 or ${SUPPORT_EMAIL}.
      </p>
      <p style="color: #5e4334; font-size: 14px;">Om Nagayakshinnyai Namaha.</p>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: params.to,
        bcc: SUPPORT_EMAIL,
        reply_to: SUPPORT_EMAIL,
        subject: `Payment Confirmation — ${params.offeringRef}`,
        html,
        attachments: params.receiptPdf
          ? [{
              filename: `receipt-${params.offeringRef}.pdf`,
              content:  params.receiptPdf.toString('base64'),
            }]
          : undefined,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error('Resend send failed', res.status, body);
      return { sent: false, error: body };
    }
    return { sent: true };
  } catch (err) {
    console.error('Resend send threw', err);
    return { sent: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function sendHomamRequestAcknowledgement(params: {
  to: string;
  name: string;
  requestRef: string;
  homamType: string;
  interest?: boolean;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = import.meta.env.RESEND_API_KEY;
  const from = import.meta.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    console.error('RESEND_API_KEY / RESEND_FROM_EMAIL not configured; skipping email send');
    return { sent: false, error: 'Email not configured' };
  }

  const interest = params.interest ?? isInterest(params.homamType);
  const eventName = isInterest(params.homamType) ? params.homamType.slice(0, -INTEREST_SUFFIX.length) : params.homamType;
  const html = `
    <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; color: #2d1810;">
      <h1 style="color: #7a1912; font-size: 22px;">Thank you, ${escapeHtml(params.name)}</h1>
      <p>We've received your ${interest ? 'interest in' : 'request for'} <strong>${escapeHtml(eventName)}</strong> at Sree Pulikkal Vishwanagayakshi Temple.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr><td style="padding: 8px 0; color: #5e4334;">Reference</td><td style="padding: 8px 0; text-align: right; font-weight: bold;">${escapeHtml(params.requestRef)}</td></tr>
        <tr style="border-top: 1px solid #dcbfa6;"><td style="padding: 8px 0; color: #5e4334;">${interest ? 'Special Event (interest)' : 'Homam / Pooja'}</td><td style="padding: 8px 0; text-align: right;">${escapeHtml(eventName)}</td></tr>
      </table>
      <p style="color: #5e4334; font-size: 14px;">
        ${interest
          ? 'Thank you for registering your interest. We will inform you by email once the date is scheduled.'
          : 'Our team will contact you shortly to confirm the date and further details.'} For any questions, contact
        the temple at +91 99463 73522 or ${SUPPORT_EMAIL}.
      </p>
      <p style="color: #5e4334; font-size: 14px;">Om Nagayakshinnyai Namaha.</p>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: params.to,
        bcc: SUPPORT_EMAIL,
        reply_to: SUPPORT_EMAIL,
        subject: `${interest ? "Interest Registered" : "Request Received"} — ${params.requestRef}`,
        html,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error('Resend send failed', res.status, body);
      return { sent: false, error: body };
    }
    return { sent: true };
  } catch (err) {
    console.error('Resend send threw', err);
    return { sent: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
