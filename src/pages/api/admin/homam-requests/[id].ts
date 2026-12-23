import type { APIRoute } from 'astro';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { SETTABLE_STATUSES } from '@/lib/poojaRequests';
import { z } from 'zod';

export const prerender = false;

const dateStr = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date');

const actionSchema = z.discriminatedUnion('action', [
  z.object({
    action:         z.literal('update_details'),
    devotee_name:   z.string().trim().min(2).max(120),
    nakshatra:      z.string().trim().min(1),
    phone:          z.string().trim().min(8).max(20),
    email:          z.string().trim().email(),
    city:           z.string().trim().max(120).optional().nullable(),
    address:        z.string().trim().max(500).optional().nullable(),
    homam_type:     z.string().trim().min(2).max(1000),
    request_kind:   z.enum(['request', 'interest']).optional(),
    preferred_date: z.string().trim().max(20).optional().nullable(),
    message:        z.string().trim().max(2500).optional().nullable(),
  }),
  z.object({ action: z.literal('set_status'), status: z.enum(SETTABLE_STATUSES as [string, ...string[]]) }),
  z.object({ action: z.literal('update_notes'), admin_notes: z.string().max(5000) }),
  z.object({
    action:         z.literal('schedule'),
    scheduled_date: dateStr,
    scheduled_time: z.string().trim().max(40).optional().nullable(),
  }),
  z.object({ action: z.literal('clear_schedule') }),
  z.object({ action: z.literal('archive') }),
  z.object({ action: z.literal('unarchive') }),
  z.object({ action: z.literal('revert') }),
]);

// Actions that change status/schedule and can be undone with "revert".
const REVERTIBLE = ['set_status', 'schedule', 'clear_schedule', 'bulk_set_status', 'bulk_schedule'];

async function requireAdmin(context: Parameters<APIRoute>[0]) {
  const supabase = createClient(context);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single();
  return p?.is_admin ? user : null;
}

const fail = (error: string, status = 500) => Response.json({ success: false, error }, { status });

/** Activity history for one request. */
export const GET: APIRoute = async (context) => {
  const user = await requireAdmin(context);
  if (!user) return fail('Forbidden', 403);
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('audit_log')
    .select('id, action, old_data, new_data, created_at, actor_id')
    .eq('table_name', 'homam_requests')
    .eq('record_id', context.params.id!)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) return fail(error.message);

  const actorIds = [...new Set((data ?? []).map((a) => a.actor_id).filter(Boolean))];
  const names: Record<string, string> = {};
  if (actorIds.length) {
    const { data: profiles } = await admin.from('profiles').select('id, full_name').in('id', actorIds);
    for (const p of profiles ?? []) names[p.id] = p.full_name ?? '';
  }
  return Response.json({
    success: true,
    data: (data ?? []).map((a) => ({ ...a, actor_name: a.actor_id ? names[a.actor_id] ?? '' : '' })),
  });
};

export const PATCH: APIRoute = async (context) => {
  const user = await requireAdmin(context);
  if (!user) return fail('Forbidden', 403);

  try {
    const { id } = context.params;
    const parsed = actionSchema.parse(await context.request.json());
    const admin  = createAdminClient();

    const { data: req } = await admin.from('homam_requests').select('*').eq('id', id!).single();
    if (!req) return fail('Not found', 404);

    let update: Record<string, unknown> = {};
    let auditExtra: Record<string, unknown> = {};

    switch (parsed.action) {
      case 'update_details':
        update = {
          devotee_name:   parsed.devotee_name,
          nakshatra:      parsed.nakshatra,
          phone:          parsed.phone,
          email:          parsed.email,
          city:           parsed.city ?? null,
          address:        parsed.address ?? null,
          homam_type:     parsed.homam_type,
          preferred_date: parsed.preferred_date || null,
          message:        parsed.message ?? null,
          ...(parsed.request_kind ? { request_kind: parsed.request_kind } : {}),
        };
        break;
      case 'set_status':
        update = { status: parsed.status };
        break;
      case 'update_notes':
        update = { admin_notes: parsed.admin_notes };
        break;
      case 'schedule':
        update = {
          scheduled_date: parsed.scheduled_date,
          scheduled_time: parsed.scheduled_time || null,
          // Scheduling moves an open request to "scheduled"; finished ones keep their status.
          ...(['new', 'contacted', 'approved'].includes(req.status) ? { status: 'scheduled' } : {}),
        };
        break;
      case 'clear_schedule':
        update = { scheduled_date: null, scheduled_time: null, ...(req.status === 'scheduled' ? { status: 'approved' } : {}) };
        break;
      case 'archive':
        update = { archived_at: new Date().toISOString() };
        break;
      case 'unarchive':
        update = { archived_at: null };
        break;
      case 'revert': {
        // Undo the most recent status/schedule change that has not already been reverted.
        const { data: history } = await admin
          .from('audit_log')
          .select('id, action, old_data, new_data')
          .eq('table_name', 'homam_requests')
          .eq('record_id', id!)
          .order('created_at', { ascending: false })
          .limit(200);
        const reverted = new Set(
          (history ?? []).filter((h) => h.action === 'revert').map((h) => (h.new_data as { reverted_audit_id?: string })?.reverted_audit_id),
        );
        const target = (history ?? []).find((h) => REVERTIBLE.includes(h.action) && !reverted.has(h.id));
        if (!target?.old_data) return fail('Nothing to revert', 409);
        const old = target.old_data as Record<string, unknown>;
        update = {
          status:         old.status ?? req.status,
          scheduled_date: old.scheduled_date ?? null,
          scheduled_time: old.scheduled_time ?? null,
        };
        auditExtra = { reverted_audit_id: target.id, reverted_action: target.action };
        break;
      }
    }

    const { data, error } = await admin.from('homam_requests').update(update).eq('id', id!).select().single();
    if (error) return fail(error.message);

    await admin.from('audit_log').insert({
      table_name: 'homam_requests', record_id: id,
      action: parsed.action, old_data: req, new_data: { ...update, ...auditExtra }, actor_id: user.id,
    });

    return Response.json({ success: true, data });
  } catch (err) {
    if (err instanceof z.ZodError) return fail(err.issues[0].message, 422);
    console.error('admin homam-requests PATCH error', err);
    return fail('Internal error');
  }
};

/** Permanent delete — the request reference must be typed back to confirm. */
export const DELETE: APIRoute = async (context) => {
  const user = await requireAdmin(context);
  if (!user) return fail('Forbidden', 403);
  try {
    const { id } = context.params;
    const { confirm } = z.object({ confirm: z.string() }).parse(await context.request.json());
    const admin = createAdminClient();
    const { data: req } = await admin.from('homam_requests').select('*').eq('id', id!).single();
    if (!req) return fail('Not found', 404);
    if (confirm.trim().toUpperCase() !== String(req.request_ref).toUpperCase()) {
      return fail('Confirmation code does not match the request reference', 422);
    }
    const { error } = await admin.from('homam_requests').delete().eq('id', id!);
    if (error) return fail(error.message);
    await admin.from('audit_log').insert({
      table_name: 'homam_requests', record_id: id, action: 'delete', old_data: req, actor_id: user.id,
    });
    return Response.json({ success: true });
  } catch (err) {
    if (err instanceof z.ZodError) return fail('Confirmation code required', 422);
    console.error('admin homam-requests DELETE error', err);
    return fail('Internal error');
  }
};
