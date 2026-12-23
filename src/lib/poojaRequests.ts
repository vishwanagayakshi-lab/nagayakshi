// Shared definitions for the Pooja Requests module (table: homam_requests).
import { INTEREST_SUFFIX, OTHER_CHOICE } from './homams';

export type RequestKind = 'request' | 'interest';

export const REQUEST_STATUSES = [
  'new', 'contacted', 'approved', 'scheduled', 'completed', 'rejected', 'cancelled', 'converted',
] as const;
export type RequestStatus = typeof REQUEST_STATUSES[number];

/** Statuses an admin can pick (converted is only kept for old rows). */
export const SETTABLE_STATUSES: RequestStatus[] = ['new', 'contacted', 'approved', 'scheduled', 'completed', 'rejected', 'cancelled'];

export const STATUS_LABEL: Record<RequestStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  approved: 'Approved',
  scheduled: 'Scheduled',
  completed: 'Completed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  converted: 'Converted',
};

export const STATUS_COLOR: Record<RequestStatus, { fg: string; bg: string }> = {
  new:       { fg: '#1d4ed8', bg: '#dbeafe' },
  contacted: { fg: '#b45309', bg: '#fef3c7' },
  approved:  { fg: '#047857', bg: '#d1fae5' },
  scheduled: { fg: '#6d28d9', bg: '#ede9fe' },
  completed: { fg: '#334155', bg: '#e2e8f0' },
  rejected:  { fg: '#b91c1c', bg: '#fee2e2' },
  cancelled: { fg: '#9f1239', bg: '#ffe4e6' },
  converted: { fg: '#0f766e', bg: '#ccfbf1' },
};

export const KIND_LABEL: Record<RequestKind, string> = { request: 'Request', interest: 'Special Event' };

/** The individual poojas/homams in a request's homam_type ("A, B — Interest" → ["A", "B"]). */
export function parsePoojas(homamType: string): string[] {
  const base = homamType.endsWith(INTEREST_SUFFIX) ? homamType.slice(0, -INTEREST_SUFFIX.length) : homamType;
  return base.split(',').map((s) => s.trim()).filter(Boolean).map((n) => (n === OTHER_CHOICE ? 'Other' : n));
}

/** Older rows marked interest with a suffix before request_kind existed. */
export function kindOf(row: { request_kind?: string | null; homam_type: string }): RequestKind {
  if (row.request_kind === 'interest' || row.homam_type.endsWith(INTEREST_SUFFIX)) return 'interest';
  return 'request';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2027-03-01" → "Mar 2027". */
export function fmtMonthYear(d: string | null | undefined): string {
  if (!d) return '';
  const [y, m] = d.split('-');
  return MONTHS[Number(m) - 1] ? `${MONTHS[Number(m) - 1]} ${y}` : d;
}

/** "2027-03-14" → "14 Mar 2027". */
export function fmtDay(d: string | null | undefined): string {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  return MONTHS[Number(m) - 1] ? `${Number(day)} ${MONTHS[Number(m) - 1]} ${y}` : d;
}

/** Preferred date: new requests store a month (the 1st); older ones an exact day. */
export function fmtPreferred(d: string | null | undefined): string {
  if (!d) return '';
  return d.endsWith('-01') ? fmtMonthYear(d) : fmtDay(d);
}
