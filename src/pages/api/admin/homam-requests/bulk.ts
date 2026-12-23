import type { APIRoute } from 'astro';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { SETTABLE_STATUSES } from '@/lib/poojaRequests';
import { z } from 'zod';

export const prerender = false;

const schema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(1000),
}).and(z.discriminatedUnion('action', [
  z.object({ action: z.literal('set_status'), status: z.enum(SETTABLE_STATUSES as [string, ...string[]]) }),
  z.object({
    action:         z.literal('schedule'),
    scheduled_date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date'),
    scheduled_time: z.string().trim().max(40).optional().nullable(),
  }),
  z.object({ action: z.literal('archive') }),
  z.object({ action: z.literal('unarchive') }),
  // Typing DELETE confirms a permanent bulk delete.
  z.object({ action: z.literal('delete'), confirm: z.literal('DELETE') }),
]));

async function requireAdmin(context: Parameters<APIRoute>[0]) {
  const supabase = createClient(context);
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from('profiles').select('is_admin').eq('id', user.id).single();
  return p?.is_admin ? user : null;
}

const fail = (error: string, status = 500) => Response.json({ success: false, error }, { status });

export const POST: APIRoute = async (context) => {
  const user = await requireAdmin(context);
  if (!user) return fail('Forbidden', 403);

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await context.request.json());
  } catch (err) {
    if (err instanceof z.ZodError) {
      const issue = err.issues[0];
      return fail(issue.path.includes('confirm') ? 'Type DELETE to confirm' : issue.message, 422);
    }
    return fail('Invalid request', 400);
  }

  const admin = createAdminClient();
  const { data: before, error: readErr } = await admin.from('homam_requests').select('*').in('id', body.ids);
  if (readErr) return fail(readErr.message);
  if (!before?.length) return fail('No matching requests', 404);

  const audit = (action: string, newData?: Record<string, unknown>) =>
    admin.from('audit_log').insert(before.map((r) => ({
      table_name: 'homam_requests', record_id: r.id, action, old_data: r, new_data: newData ?? null, actor_id: user.id,
    })));

  if (body.action === 'delete') {
    const { error } = await admin.from('homam_requests').delete().in('id', body.ids);
    if (error) return fail(error.message);
    await audit('delete');
    return Response.json({ success: true, data: { deleted: before.length } });
  }

  if (body.action === 'schedule') {
    const fields = { scheduled_date: body.scheduled_date, scheduled_time: body.scheduled_time || null };
    // Open requests become "scheduled"; finished ones keep their status.
    const open = before.filter((r) => ['new', 'contacted', 'approved'].includes(r.status)).map((r) => r.id);
    const { error } = await admin.from('homam_requests').update(fields).in('id', body.ids);
    if (error) return fail(error.message);
    if (open.length) {
      const { error: e2 } = await admin.from('homam_requests').update({ status: 'scheduled' }).in('id', open);
      if (e2) return fail(e2.message);
    }
    await audit('bulk_schedule', fields);
  } else {
    const update =
      body.action === 'set_status' ? { status: body.status }
      : body.action === 'archive' ? { archived_at: new Date().toISOString() }
      : { archived_at: null };
    const { error } = await admin.from('homam_requests').update(update).in('id', body.ids);
    if (error) return fail(error.message);
    await audit(body.action === 'set_status' ? 'bulk_set_status' : body.action, update);
  }

  const { data: after } = await admin.from('homam_requests').select('*').in('id', body.ids);
  return Response.json({ success: true, data: after ?? [] });
};
