'use client';
// Pooja Requests — admin module (table: homam_requests).
// Summary, filters (pooja, month, year…), bulk actions, detail drawer with
// status workflow, scheduling, revert, notes, activity history and delete.
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { toast, Toaster } from 'sonner';
import { fmtDateTime } from '@/lib/utils';
import { NAKSHATRAS, getNakshatraByKey, nakshatraLabel } from '@/lib/nakshatra';
import { REQUEST_CHOICES, INTEREST_CHOICES, OTHER_CHOICE } from '@/lib/homams';
import {
  SETTABLE_STATUSES, STATUS_LABEL, STATUS_COLOR, KIND_LABEL,
  parsePoojas, kindOf, fmtMonthYear, fmtDay, fmtPreferred,
  type RequestStatus, type RequestKind,
} from '@/lib/poojaRequests';

interface PoojaRequest {
  id: string;
  request_ref: string;
  devotee_name: string;
  nakshatra: string;
  phone: string;
  email: string;
  city: string | null;
  address: string | null;
  homam_type: string;
  request_kind?: RequestKind | null;
  preferred_date: string | null;
  scheduled_date?: string | null;
  scheduled_time?: string | null;
  archived_at?: string | null;
  message: string | null;
  status: RequestStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at?: string | null;
}

interface Row extends PoojaRequest {
  poojas: string[];
  kind: RequestKind;
  prefYM: string;   // YYYY-MM or ''
  schedYM: string;  // YYYY-MM or ''
  nakLabel: string;
}

type SortKey = 'created_at' | 'devotee_name' | 'preferred_date' | 'scheduled_date' | 'status' | 'request_ref';
type ArchivedView = 'active' | 'archived' | 'all';

const ALL_POOJAS = [...REQUEST_CHOICES.map((c) => c.name), ...INTEREST_CHOICES.map((c) => c.name)];
const PAGE_SIZES = [25, 50, 100];

function enrich(r: PoojaRequest): Row {
  return {
    ...r,
    poojas: parsePoojas(r.homam_type),
    kind: kindOf(r),
    prefYM: r.preferred_date ? r.preferred_date.slice(0, 7) : '',
    schedYM: r.scheduled_date ? r.scheduled_date.slice(0, 7) : '',
    nakLabel: getNakshatraByKey(r.nakshatra)?.sanskrit ?? r.nakshatra,
  };
}

function ymLabel(ym: string) { return fmtMonthYear(`${ym}-01`); }

function csvCell(v: unknown) {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));
  if (!data.success) throw new Error(data.error || 'Request failed');
  return data.data;
}

// ─── small UI bits ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: RequestStatus }) {
  const c = STATUS_COLOR[status] ?? STATUS_COLOR.new;
  return <span className="prm-badge" style={{ color: c.fg, background: c.bg }}>{STATUS_LABEL[status] ?? status}</span>;
}

function KindBadge({ kind }: { kind: RequestKind }) {
  return <span className={`prm-kind prm-kind-${kind}`}>{KIND_LABEL[kind]}</span>;
}

function Copy({ text }: { text: string }) {
  return (
    <button type="button" className="prm-copy" title="Copy"
      onClick={(e) => { e.stopPropagation(); navigator.clipboard?.writeText(text).then(() => toast.success('Copied')); }}>
      ⧉
    </button>
  );
}

// ─── main panel ──────────────────────────────────────────────────────────────

export default function AdminHomamRequestsPanel() {
  const [requests, setRequests] = useState<PoojaRequest[]>([]);
  const [loading, setLoading]   = useState(true);
  const [loadErr, setLoadErr]   = useState('');

  // filters
  const [q, setQ]                   = useState('');
  const [poojaSel, setPoojaSel]     = useState<string[]>([]);
  const [kind, setKind]             = useState<'' | RequestKind>('');
  const [prefYears, setPrefYears]   = useState<string[]>([]);
  const [prefMonthSel, setPrefMonthSel]   = useState<string[]>([]);   // YYYY-MM
  const [schedMonthSel, setSchedMonthSel] = useState<string[]>([]);   // YYYY-MM
  const [statuses, setStatuses]     = useState<Set<RequestStatus>>(new Set());
  const [archived, setArchived]     = useState<ArchivedView>('active');

  // table
  const [sortKey, setSortKey]   = useState<SortKey>('created_at');
  const [sortDir, setSortDir]   = useState<'asc' | 'desc'>('desc');
  const [page, setPage]         = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openId, setOpenId]     = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadErr('');
    try {
      const data = await api('/api/admin/homam-requests?limit=5000', 'GET');
      setRequests(data);
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : 'Could not load requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => requests.map(enrich), [requests]);

  const upsert = useCallback((updated: PoojaRequest[]) => {
    setRequests((cur) => {
      const map = new Map(updated.map((u) => [u.id, u]));
      return cur.map((r) => map.get(r.id) ?? r);
    });
  }, []);

  const remove = useCallback((ids: string[]) => {
    setRequests((cur) => cur.filter((r) => !ids.includes(r.id)));
    setSelected((cur) => { const n = new Set(cur); ids.forEach((i) => n.delete(i)); return n; });
  }, []);

  const baseFiltered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (archived === 'active' && r.archived_at) return false;
      if (archived === 'archived' && !r.archived_at) return false;
      if (kind && r.kind !== kind) return false;
      if (statuses.size && !statuses.has(r.status)) return false;
      if (prefYears.length && !prefYears.includes(r.prefYM.slice(0, 4))) return false;
      if (prefMonthSel.length && !prefMonthSel.includes(r.prefYM)) return false;
      if (schedMonthSel.length && !schedMonthSel.includes(r.schedYM)) return false;
      if (needle) {
        const hay = `${r.request_ref} ${r.devotee_name} ${r.phone} ${r.email} ${r.city ?? ''} ${r.homam_type} ${r.message ?? ''} ${r.admin_notes ?? ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [rows, q, kind, statuses, prefYears, prefMonthSel, schedMonthSel, archived]);

  const filtered = useMemo(
    () => (poojaSel.length ? baseFiltered.filter((r) => r.poojas.some((p) => poojaSel.includes(p))) : baseFiltered),
    [baseFiltered, poojaSel],
  );

  const sorted = useMemo(() => {
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = (a[sortKey] ?? '') as string;
      const bv = (b[sortKey] ?? '') as string;
      if (!av && bv) return 1;      // empty values last
      if (av && !bv) return -1;
      return av < bv ? -dir : av > bv ? dir : 0;
    });
  }, [filtered, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pageRows  = sorted.slice(page * pageSize, page * pageSize + pageSize);
  useEffect(() => { setPage(0); }, [q, poojaSel, kind, prefYears, prefMonthSel, schedMonthSel, statuses, archived, pageSize]);
  useEffect(() => { if (page >= pageCount) setPage(pageCount - 1); }, [page, pageCount]);

  // Filter option lists
  const poojaOptions = useMemo(() => {
    const seen = new Set(ALL_POOJAS);
    rows.forEach((r) => r.poojas.forEach((p) => seen.add(p)));
    return [...seen];
  }, [rows]);
  const prefMonths  = useMemo(() => [...new Set(rows.map((r) => r.prefYM).filter(Boolean))].sort(), [rows]);
  const schedMonths = useMemo(() => [...new Set(rows.map((r) => r.schedYM).filter(Boolean))].sort(), [rows]);
  const years       = useMemo(() => [...new Set(prefMonths.map((m) => m.slice(0, 4)))].sort(), [prefMonths]);

  const counts = useMemo(() => {
    const active = rows.filter((r) => !r.archived_at);
    return {
      total: active.length,
      fresh: active.filter((r) => r.status === 'new').length,
      open: active.filter((r) => ['contacted', 'approved'].includes(r.status)).length,
      scheduled: active.filter((r) => r.status === 'scheduled').length,
      interest: active.filter((r) => r.kind === 'interest' && !['completed', 'rejected', 'cancelled'].includes(r.status)).length,
    };
  }, [rows]);

  const anyFilter = !!(q || poojaSel.length || kind || prefYears.length || prefMonthSel.length || schedMonthSel.length || statuses.size || archived !== 'active');
  function clearFilters() {
    setQ(''); setPoojaSel([]); setKind(''); setPrefYears([]); setPrefMonthSel([]); setSchedMonthSel([]); setStatuses(new Set()); setArchived('active');
  }

  function toggleSort(k: SortKey) {
    if (sortKey === k) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(k); setSortDir(k === 'devotee_name' || k === 'request_ref' ? 'asc' : 'desc'); }
  }

  function exportCsv() {
    const head = ['Ref', 'Name', 'Nakshatra', 'Phone', 'Email', 'City', 'Address', 'Type', 'Poojas', 'Preferred Month', 'Scheduled Date', 'Scheduled Time', 'Status', 'Archived', 'Message', 'Internal Notes', 'Submitted'];
    const lines = sorted.map((r) => [
      r.request_ref, r.devotee_name, r.nakLabel, r.phone, r.email, r.city, r.address, KIND_LABEL[r.kind],
      r.poojas.join('; '), fmtPreferred(r.preferred_date), r.scheduled_date ?? '', r.scheduled_time ?? '',
      STATUS_LABEL[r.status], r.archived_at ? 'Yes' : '', r.message, r.admin_notes, r.created_at,
    ].map(csvCell).join(','));
    const blob = new Blob(['\ufeff' + [head.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pooja-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const pageIds = pageRows.map((r) => r.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const openRow = openId ? rows.find((r) => r.id === openId) ?? null : null;

  if (loading) return <p className="prm-empty">Loading pooja requests…</p>;
  if (loadErr) return <p className="prm-empty">Could not load: {loadErr} <button className="prm-btn" onClick={load}>Retry</button></p>;

  return (
    <div className="prm">
      <style>{CSS}</style>
      <Toaster richColors position="top-right" />

      {/* Summary */}
      <div className="prm-stats">
        <StatCard label="Active requests" value={counts.total} onClick={() => { clearFilters(); }} />
        <StatCard label="New" value={counts.fresh} tone="blue" onClick={() => { clearFilters(); setStatuses(new Set(['new'])); }} />
        <StatCard label="Contacted / Approved" value={counts.open} tone="amber" onClick={() => { clearFilters(); setStatuses(new Set(['contacted', 'approved'])); }} />
        <StatCard label="Scheduled" value={counts.scheduled} tone="violet" onClick={() => { clearFilters(); setStatuses(new Set(['scheduled'])); }} />
        <StatCard label="Special event interest" value={counts.interest} tone="green" onClick={() => { clearFilters(); setKind('interest'); }} />
      </div>

      {/* Filters */}
      <section className="prm-card prm-filters">
        <input className="prm-input prm-search" placeholder="Search name, phone, email, ref, notes…" value={q} onChange={(e) => setQ(e.target.value)} />
        <MultiSelect allLabel="All poojas / homams" unit="poojas" searchable
          options={poojaOptions.map((p) => ({ value: p, label: p }))} value={poojaSel} onChange={setPoojaSel} />
        <select className="prm-input" value={kind} onChange={(e) => setKind(e.target.value as '' | RequestKind)}>
          <option value="">Requests + Special events</option>
          <option value="request">Requests only</option>
          <option value="interest">Special event interest only</option>
        </select>
        <MultiSelect allLabel="Any year" unit="years"
          options={years.map((y) => ({ value: y, label: y }))} value={prefYears}
          onChange={(v) => { setPrefYears(v); setPrefMonthSel((cur) => (v.length ? cur.filter((m) => v.includes(m.slice(0, 4))) : cur)); }} />
        <MultiSelect allLabel="Any preferred month" unit="months"
          options={prefMonths.filter((m) => !prefYears.length || prefYears.includes(m.slice(0, 4))).map((m) => ({ value: m, label: ymLabel(m) }))}
          value={prefMonthSel} onChange={setPrefMonthSel} />
        <MultiSelect allLabel="Any scheduled month" unit="months"
          options={schedMonths.map((m) => ({ value: m, label: ymLabel(m) }))} value={schedMonthSel} onChange={setSchedMonthSel} />
        <select className="prm-input" value={archived} onChange={(e) => setArchived(e.target.value as ArchivedView)}>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
          <option value="all">Active + archived</option>
        </select>
        <div className="prm-status-chips">
          {SETTABLE_STATUSES.map((s) => {
            const on = statuses.has(s);
            const c = STATUS_COLOR[s];
            return (
              <button key={s} className={`prm-chip${on ? ' on' : ''}`}
                style={on ? { color: c.fg, background: c.bg, borderColor: c.fg } : undefined}
                onClick={() => setStatuses((cur) => { const n = new Set(cur); on ? n.delete(s) : n.add(s); return n; })}>
                {STATUS_LABEL[s]}
              </button>
            );
          })}
          {anyFilter && <button className="prm-link" onClick={clearFilters}>Clear all filters</button>}
        </div>
      </section>

      {/* Bulk bar */}
      {selected.size > 0 && (
        <BulkBar
          ids={[...selected]}
          showUnarchive={archived !== 'active'}
          onDone={(updated) => { upsert(updated); }}
          onDeleted={(ids) => remove(ids)}
          onClear={() => setSelected(new Set())}
        />
      )}

      {/* Table */}
      <section className="prm-card prm-table-card">
        <div className="prm-table-head">
          <span className="prm-muted">
            {sorted.length} of {rows.length} request{rows.length !== 1 ? 's' : ''}
            {selected.size > 0 && <> · <b>{selected.size} selected</b></>}
            {sorted.length > pageRows.length && selected.size < sorted.length && (
              <> · <button className="prm-link" onClick={() => setSelected(new Set(sorted.map((r) => r.id)))}>Select all {sorted.length} filtered</button></>
            )}
          </span>
          <div className="prm-row-gap">
            <button className="prm-btn" onClick={load} title="Reload">↻ Refresh</button>
            <button className="prm-btn" onClick={exportCsv} disabled={!sorted.length}>⬇ Export CSV</button>
          </div>
        </div>
        <div className="prm-table-wrap">
          <table className="prm-table">
            <thead>
              <tr>
                <th className="prm-cb">
                  <input type="checkbox" checked={allPageSelected} aria-label="Select page"
                    onChange={() => setSelected((cur) => {
                      const n = new Set(cur);
                      if (allPageSelected) pageIds.forEach((i) => n.delete(i)); else pageIds.forEach((i) => n.add(i));
                      return n;
                    })} />
                </th>
                <Th k="request_ref" label="Ref" {...{ sortKey, sortDir, toggleSort }} />
                <Th k="devotee_name" label="Devotee" {...{ sortKey, sortDir, toggleSort }} />
                <th>Poojas / Homams</th>
                <Th k="preferred_date" label="Preferred" {...{ sortKey, sortDir, toggleSort }} />
                <Th k="scheduled_date" label="Scheduled" {...{ sortKey, sortDir, toggleSort }} />
                <Th k="status" label="Status" {...{ sortKey, sortDir, toggleSort }} />
                <Th k="created_at" label="Submitted" {...{ sortKey, sortDir, toggleSort }} />
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => (
                <tr key={r.id} className={`${selected.has(r.id) ? 'sel' : ''}${r.archived_at ? ' arch' : ''}`} onClick={() => setOpenId(r.id)}>
                  <td className="prm-cb" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={selected.has(r.id)} aria-label={`Select ${r.request_ref}`}
                      onChange={() => setSelected((cur) => { const n = new Set(cur); n.has(r.id) ? n.delete(r.id) : n.add(r.id); return n; })} />
                  </td>
                  <td className="prm-mono">{r.request_ref}</td>
                  <td>
                    <div className="prm-strong">{r.devotee_name}</div>
                    <div className="prm-sub">{r.phone} · {r.nakLabel}</div>
                  </td>
                  <td>
                    <div className="prm-tags">
                      <KindBadge kind={r.kind} />
                      {r.poojas.slice(0, 2).map((p) => <span key={p} className="prm-tag">{p}</span>)}
                      {r.poojas.length > 2 && <span className="prm-tag prm-tag-more">+{r.poojas.length - 2}</span>}
                    </div>
                  </td>
                  <td>{r.kind === 'interest' ? <span className="prm-sub">—</span> : fmtPreferred(r.preferred_date) || <span className="prm-sub">Any</span>}</td>
                  <td>{r.scheduled_date ? <><div>{fmtDay(r.scheduled_date)}</div>{r.scheduled_time && <div className="prm-sub">{r.scheduled_time}</div>}</> : <span className="prm-sub">—</span>}</td>
                  <td><StatusBadge status={r.status} />{r.archived_at && <span className="prm-arch-tag">Archived</span>}</td>
                  <td className="prm-sub prm-nowrap">{fmtDateTime(r.created_at)}</td>
                </tr>
              ))}
              {!pageRows.length && (
                <tr><td colSpan={8} className="prm-empty">{rows.length ? 'No requests match these filters.' : 'No pooja requests yet.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="prm-pager">
          <span className="prm-muted">Rows per page
            <select className="prm-input prm-input-sm" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </span>
          <span className="prm-row-gap">
            <button className="prm-btn" disabled={page === 0} onClick={() => setPage(0)}>«</button>
            <button className="prm-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>‹</button>
            <span className="prm-muted">Page {page + 1} of {pageCount}</span>
            <button className="prm-btn" disabled={page >= pageCount - 1} onClick={() => setPage((p) => p + 1)}>›</button>
            <button className="prm-btn" disabled={page >= pageCount - 1} onClick={() => setPage(pageCount - 1)}>»</button>
          </span>
        </div>
      </section>

      {openRow && (
        <DetailDrawer
          key={openRow.id}
          row={openRow}
          onClose={() => setOpenId(null)}
          onChanged={(u) => upsert([u])}
          onDeleted={(id) => { remove([id]); setOpenId(null); }}
        />
      )}
    </div>
  );
}

function MultiSelect({ allLabel, unit, options, value, onChange, searchable }: {
  allLabel: string; unit: string; options: { value: string; label: string }[];
  value: string[]; onChange: (v: string[]) => void; searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const shown = find ? options.filter((o) => o.label.toLowerCase().includes(find.toLowerCase())) : options;
  const label =
    value.length === 0 ? allLabel
    : value.length === 1 ? options.find((o) => o.value === value[0])?.label ?? value[0]
    : `${value.length} ${unit}`;
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);

  return (
    <div className="prm-ms" ref={ref}>
      <button type="button" className={`prm-input prm-ms-btn${value.length ? ' has' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="prm-ms-label">{label}</span>
        {value.length > 0 && (
          <span className="prm-ms-clear" role="button" aria-label="Clear" onClick={(e) => { e.stopPropagation(); onChange([]); }}>×</span>
        )}
        <span className="prm-ms-caret">▾</span>
      </button>
      {open && (
        <div className="prm-ms-pop">
          {searchable && options.length > 6 && (
            <input className="prm-input prm-input-sm prm-ms-find" placeholder="Search…" value={find} onChange={(e) => setFind(e.target.value)} autoFocus />
          )}
          <div className="prm-ms-actions">
            <button type="button" className="prm-link" onClick={() => onChange([...new Set([...value, ...shown.map((o) => o.value)])])}>Select all</button>
            <button type="button" className="prm-link" onClick={() => onChange([])} disabled={!value.length}>Clear</button>
          </div>
          <div className="prm-ms-list">
            {shown.length ? shown.map((o) => (
              <label key={o.value} className="prm-ms-opt">
                <input type="checkbox" checked={value.includes(o.value)} onChange={() => toggle(o.value)} />
                <span>{o.label}</span>
              </label>
            )) : <p className="prm-muted prm-ms-none">{options.length ? 'No matches' : 'Nothing to choose yet'}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, tone, onClick }: { label: string; value: number; tone?: string; onClick: () => void }) {
  return (
    <button className={`prm-stat${tone ? ` prm-stat-${tone}` : ''}`} onClick={onClick}>
      <span className="prm-stat-value">{value}</span>
      <span className="prm-stat-label">{label}</span>
    </button>
  );
}

function Th({ k, label, sortKey, sortDir, toggleSort }: { k: SortKey; label: string; sortKey: SortKey; sortDir: 'asc' | 'desc'; toggleSort: (k: SortKey) => void }) {
  const on = sortKey === k;
  return (
    <th className="prm-sortable" onClick={() => toggleSort(k)} aria-sort={on ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      {label} <span className={`prm-sort${on ? ' on' : ''}`}>{on ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}</span>
    </th>
  );
}

// ─── bulk actions ────────────────────────────────────────────────────────────

function BulkBar({ ids, showUnarchive, onDone, onDeleted, onClear }: {
  ids: string[]; showUnarchive: boolean;
  onDone: (rows: PoojaRequest[]) => void; onDeleted: (ids: string[]) => void; onClear: () => void;
}) {
  const [status, setStatus] = useState<RequestStatus>('approved');
  const [date, setDate]     = useState('');
  const [time, setTime]     = useState('');
  const [busy, setBusy]     = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [delText, setDelText] = useState('');

  async function run(body: Record<string, unknown>, okMsg: string) {
    setBusy(true);
    try {
      const data = await api('/api/admin/homam-requests/bulk', 'POST', { ids, ...body });
      if (body.action === 'delete') onDeleted(ids); else onDone(data);
      toast.success(okMsg);
      if (body.action === 'delete') { setConfirmDel(false); setDelText(''); onClear(); }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  const n = ids.length;
  return (
    <section className="prm-bulk">
      <b>{n} selected</b>
      <span className="prm-bulk-group">
        <select className="prm-input prm-input-sm" value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>
          {SETTABLE_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <button className="prm-btn" disabled={busy} onClick={() => run({ action: 'set_status', status }, `${n} set to ${STATUS_LABEL[status]}`)}>Set status</button>
      </span>
      <span className="prm-bulk-group">
        <input type="date" className="prm-input prm-input-sm" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Schedule date" />
        <input className="prm-input prm-input-sm prm-time" placeholder="Time (e.g. 7:00 AM)" value={time} onChange={(e) => setTime(e.target.value)} />
        <button className="prm-btn prm-btn-primary" disabled={busy || !date}
          onClick={() => run({ action: 'schedule', scheduled_date: date, scheduled_time: time }, `${n} scheduled for ${fmtDay(date)}`)}>Schedule</button>
      </span>
      <span className="prm-bulk-group">
        <button className="prm-btn" disabled={busy} onClick={() => run({ action: 'archive' }, `${n} archived`)}>Archive</button>
        {showUnarchive && <button className="prm-btn" disabled={busy} onClick={() => run({ action: 'unarchive' }, `${n} restored`)}>Unarchive</button>}
        {!confirmDel ? (
          <button className="prm-btn prm-btn-danger" disabled={busy} onClick={() => setConfirmDel(true)}>Delete…</button>
        ) : (
          <>
            <input className="prm-input prm-input-sm" placeholder="Type DELETE" value={delText} onChange={(e) => setDelText(e.target.value)} autoFocus />
            <button className="prm-btn prm-btn-danger" disabled={busy || delText !== 'DELETE'} onClick={() => run({ action: 'delete', confirm: 'DELETE' }, `${n} deleted`)}>Delete {n} permanently</button>
            <button className="prm-link" onClick={() => { setConfirmDel(false); setDelText(''); }}>Cancel</button>
          </>
        )}
      </span>
      <button className="prm-link prm-bulk-clear" onClick={onClear}>Clear selection</button>
    </section>
  );
}

// ─── detail drawer ───────────────────────────────────────────────────────────

interface AuditEntry {
  id: string; action: string; created_at: string; actor_name: string;
  old_data: Record<string, unknown> | null; new_data: Record<string, unknown> | null;
}

const ACTION_TEXT: Record<string, string> = {
  update_details: 'Details edited', set_status: 'Status changed', bulk_set_status: 'Status changed (bulk)',
  update_notes: 'Notes updated', schedule: 'Scheduled', bulk_schedule: 'Scheduled (bulk)', clear_schedule: 'Schedule cleared',
  archive: 'Archived', unarchive: 'Restored from archive', revert: 'Reverted last change', delete: 'Deleted',
  convert_to_offering: 'Converted to payment request',
};

const NEXT_STEPS: Partial<Record<RequestStatus, { status: RequestStatus; label: string; tone?: 'primary' | 'danger' }[]>> = {
  new:       [{ status: 'contacted', label: 'Mark Contacted' }, { status: 'approved', label: 'Approve', tone: 'primary' }, { status: 'rejected', label: 'Reject', tone: 'danger' }],
  contacted: [{ status: 'approved', label: 'Approve', tone: 'primary' }, { status: 'rejected', label: 'Reject', tone: 'danger' }],
  approved:  [{ status: 'cancelled', label: 'Cancel', tone: 'danger' }],
  scheduled: [{ status: 'completed', label: 'Mark Completed', tone: 'primary' }, { status: 'cancelled', label: 'Cancel', tone: 'danger' }],
};

function DetailDrawer({ row, onClose, onChanged, onDeleted }: {
  row: Row; onClose: () => void; onChanged: (r: PoojaRequest) => void; onDeleted: (id: string) => void;
}) {
  const [busy, setBusy]         = useState<string | null>(null);
  const [editing, setEditing]   = useState(false);
  const [notes, setNotes]       = useState(row.admin_notes ?? '');
  const [schedOpen, setSchedOpen] = useState(false);
  const [sDate, setSDate]       = useState(row.scheduled_date ?? '');
  const [sTime, setSTime]       = useState(row.scheduled_time ?? '');
  const [history, setHistory]   = useState<AuditEntry[] | null>(null);
  const [delOpen, setDelOpen]   = useState(false);
  const [delCode, setDelCode]   = useState('');

  const url = `/api/admin/homam-requests/${row.id}`;

  const loadHistory = useCallback(async () => {
    try { setHistory(await api(url, 'GET')); } catch { setHistory([]); }
  }, [url]);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function act(body: Record<string, unknown>, okMsg: string, key = String(body.action)) {
    setBusy(key);
    try {
      const updated = await api(url, 'PATCH', body);
      onChanged(updated);
      toast.success(okMsg);
      loadHistory();
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed');
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function del() {
    setBusy('delete');
    try {
      await api(url, 'DELETE', { confirm: delCode });
      toast.success(`${row.request_ref} deleted`);
      onDeleted(row.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setBusy(null);
    }
  }

  const steps = NEXT_STEPS[row.status] ?? [];
  const canSchedule = !['completed', 'rejected', 'cancelled'].includes(row.status);

  return (
    <div className="prm-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="prm-drawer" role="dialog" aria-label={`Request ${row.request_ref}`}>
        <header className="prm-drawer-head">
          <div>
            <div className="prm-mono prm-sub">{row.request_ref} <Copy text={row.request_ref} /></div>
            <h2>{row.devotee_name}</h2>
            <div className="prm-row-gap">
              <StatusBadge status={row.status} />
              <KindBadge kind={row.kind} />
              {row.archived_at && <span className="prm-arch-tag">Archived</span>}
            </div>
          </div>
          <button className="prm-x" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <div className="prm-drawer-body">
          {/* Workflow */}
          <section className="prm-sec">
            <h3>Workflow</h3>
            <div className="prm-row-gap prm-wrap">
              {steps.map((s) => (
                <button key={s.status} className={`prm-btn${s.tone ? ` prm-btn-${s.tone}` : ''}`} disabled={!!busy}
                  onClick={() => act({ action: 'set_status', status: s.status }, `Marked ${STATUS_LABEL[s.status]}`, s.status)}>
                  {busy === s.status ? '…' : s.label}
                </button>
              ))}
              {canSchedule && (
                <button className={`prm-btn${row.status === 'approved' ? ' prm-btn-primary' : ''}`} disabled={!!busy} onClick={() => setSchedOpen((v) => !v)}>
                  {row.scheduled_date ? 'Reschedule' : 'Schedule date'}
                </button>
              )}
              <button className="prm-btn" disabled={!!busy} onClick={() => act({ action: 'revert' }, 'Last change reverted', 'revert')}
                title="Undo the most recent status or schedule change">
                {busy === 'revert' ? '…' : '↶ Revert'}
              </button>
            </div>

            {schedOpen && canSchedule && (
              <div className="prm-sched">
                <label>Date<input type="date" className="prm-input" value={sDate} onChange={(e) => setSDate(e.target.value)} /></label>
                <label>Time / slot<input className="prm-input" placeholder="e.g. 7:00 AM or Morning" value={sTime} onChange={(e) => setSTime(e.target.value)} /></label>
                <div className="prm-row-gap">
                  <button className="prm-btn prm-btn-primary" disabled={!sDate || !!busy}
                    onClick={async () => { if (await act({ action: 'schedule', scheduled_date: sDate, scheduled_time: sTime }, `Scheduled for ${fmtDay(sDate)}`)) setSchedOpen(false); }}>
                    Save schedule
                  </button>
                  {row.scheduled_date && (
                    <button className="prm-btn" disabled={!!busy}
                      onClick={async () => { if (await act({ action: 'clear_schedule' }, 'Schedule cleared')) { setSDate(''); setSTime(''); setSchedOpen(false); } }}>
                      Clear schedule
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="prm-kv-grid">
              <KV label="Scheduled" value={row.scheduled_date ? `${fmtDay(row.scheduled_date)}${row.scheduled_time ? ` · ${row.scheduled_time}` : ''}` : '—'} />
              <KV label="Preferred month" value={row.kind === 'interest' ? 'Not asked (special event)' : fmtPreferred(row.preferred_date) || 'Any month'} />
              <div>
                <span className="prm-k">Set status</span>
                <select className="prm-input prm-input-sm" value={row.status} disabled={!!busy}
                  onChange={(e) => act({ action: 'set_status', status: e.target.value }, `Status set to ${STATUS_LABEL[e.target.value as RequestStatus]}`)}>
                  {[...SETTABLE_STATUSES, ...(SETTABLE_STATUSES.includes(row.status) ? [] : [row.status])].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
              </div>
              <KV label="Last updated" value={row.updated_at ? fmtDateTime(row.updated_at) : '—'} />
            </div>
          </section>

          {editing ? (
            <EditForm row={row} busy={busy === 'update_details'} onCancel={() => setEditing(false)}
              onSave={async (body) => { if (await act({ action: 'update_details', ...body }, 'Details updated')) setEditing(false); }} />
          ) : (
            <>
              <section className="prm-sec">
                <div className="prm-sec-head"><h3>{row.kind === 'interest' ? 'Special events' : 'Poojas / Homams'}</h3>
                  <button className="prm-link" onClick={() => setEditing(true)}>Edit details</button></div>
                <div className="prm-tags">{row.poojas.map((p) => <span key={p} className="prm-tag prm-tag-lg">{p}</span>)}</div>
                {row.message && <p className="prm-message">{row.message}</p>}
              </section>

              <section className="prm-sec">
                <h3>Devotee</h3>
                <div className="prm-kv-grid">
                  <KV label="Name" value={row.devotee_name} copy />
                  <KV label="Nakshatra" value={row.nakLabel} />
                  <KV label="Phone" value={<a href={`tel:${row.phone}`}>{row.phone}</a>} copy={row.phone} />
                  <KV label="Email" value={<a href={`mailto:${row.email}`}>{row.email}</a>} copy={row.email} />
                  <KV label="City" value={row.city || '—'} />
                  <KV label="Submitted" value={fmtDateTime(row.created_at)} />
                  {row.address && <KV label="Address" value={row.address} wide />}
                </div>
              </section>
            </>
          )}

          <section className="prm-sec">
            <h3>Internal notes</h3>
            <textarea className="prm-input prm-textarea" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="Call log, decisions, anything the team should know…" />
            <div className="prm-right">
              <button className="prm-btn prm-btn-primary" disabled={!!busy || notes === (row.admin_notes ?? '')}
                onClick={() => act({ action: 'update_notes', admin_notes: notes }, 'Notes saved')}>Save notes</button>
            </div>
          </section>

          <section className="prm-sec">
            <h3>Activity</h3>
            {history === null ? <p className="prm-muted">Loading…</p> : history.length === 0 ? <p className="prm-muted">No changes yet.</p> : (
              <ol className="prm-history">
                {history.map((h) => {
                  const from = h.old_data?.status as RequestStatus | undefined;
                  const to = h.new_data?.status as RequestStatus | undefined;
                  const sched = h.new_data?.scheduled_date as string | undefined;
                  return (
                    <li key={h.id}>
                      <span className="prm-strong">{ACTION_TEXT[h.action] ?? h.action}</span>
                      {to && from !== to && <span> · {STATUS_LABEL[from!] ?? from} → {STATUS_LABEL[to] ?? to}</span>}
                      {sched && <span> · {fmtDay(sched)}{h.new_data?.scheduled_time ? ` ${h.new_data.scheduled_time}` : ''}</span>}
                      <div className="prm-sub">{fmtDateTime(h.created_at)}{h.actor_name ? ` · ${h.actor_name}` : ''}</div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="prm-sec prm-danger">
            <h3>Archive or delete</h3>
            <div className="prm-row-gap prm-wrap">
              {row.archived_at
                ? <button className="prm-btn" disabled={!!busy} onClick={() => act({ action: 'unarchive' }, 'Restored from archive')}>Unarchive</button>
                : <button className="prm-btn" disabled={!!busy} onClick={() => act({ action: 'archive' }, 'Archived')}>Archive</button>}
              {!delOpen && <button className="prm-btn prm-btn-danger" onClick={() => setDelOpen(true)}>Delete permanently…</button>}
            </div>
            {delOpen && (
              <div className="prm-del">
                <p>This cannot be undone. Type the reference <b className="prm-mono">{row.request_ref}</b> to confirm.</p>
                <div className="prm-row-gap prm-wrap">
                  <input className="prm-input prm-mono" value={delCode} onChange={(e) => setDelCode(e.target.value)} placeholder={row.request_ref} autoFocus />
                  <button className="prm-btn prm-btn-danger" disabled={busy === 'delete' || delCode.trim().toUpperCase() !== row.request_ref.toUpperCase()} onClick={del}>
                    {busy === 'delete' ? 'Deleting…' : 'Delete'}
                  </button>
                  <button className="prm-link" onClick={() => { setDelOpen(false); setDelCode(''); }}>Cancel</button>
                </div>
              </div>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}

function KV({ label, value, copy, wide }: { label: string; value: React.ReactNode; copy?: boolean | string; wide?: boolean }) {
  const text = typeof copy === 'string' ? copy : copy && typeof value === 'string' ? value : '';
  return (
    <div style={wide ? { gridColumn: '1 / -1' } : undefined}>
      <span className="prm-k">{label}</span>
      <div className="prm-v">{value || '—'}{text && <Copy text={text} />}</div>
    </div>
  );
}

function EditForm({ row, busy, onCancel, onSave }: {
  row: Row; busy: boolean; onCancel: () => void; onSave: (body: Record<string, unknown>) => void;
}) {
  const known = row.kind === 'interest' ? INTEREST_CHOICES.map((c) => c.name) : REQUEST_CHOICES.map((c) => c.name);
  const [f, setF] = useState({
    devotee_name: row.devotee_name, nakshatra: row.nakshatra, phone: row.phone, email: row.email,
    city: row.city ?? '', address: row.address ?? '', message: row.message ?? '',
    preferred_month: row.preferred_date ? row.preferred_date.slice(0, 7) : '',
    request_kind: row.kind as RequestKind,
  });
  const [poojas, setPoojas] = useState<string[]>(row.poojas.map((p) => (p === 'Other' ? OTHER_CHOICE : p)));
  const [extra, setExtra] = useState('');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((v) => ({ ...v, [k]: e.target.value }));
  const choices = [...new Set([...(f.request_kind === 'interest' ? INTEREST_CHOICES : REQUEST_CHOICES).map((c) => c.name), ...known, ...poojas])];

  function save() {
    const list = [...poojas, ...extra.split(',').map((s) => s.trim()).filter(Boolean)];
    if (!list.length) { toast.error('Choose at least one pooja'); return; }
    onSave({
      devotee_name: f.devotee_name, nakshatra: f.nakshatra, phone: f.phone, email: f.email,
      city: f.city, address: f.address, message: f.message,
      homam_type: [...new Set(list)].join(', '),
      request_kind: f.request_kind,
      preferred_date: f.request_kind === 'interest' || !f.preferred_month ? null : `${f.preferred_month}-01`,
    });
  }

  return (
    <section className="prm-sec">
      <h3>Edit details</h3>
      <div className="prm-form">
        <label>Type
          <select className="prm-input" value={f.request_kind} onChange={set('request_kind')}>
            <option value="request">Request (preferred month)</option>
            <option value="interest">Special event interest</option>
          </select>
        </label>
        <div className="prm-form-wide">
          <span className="prm-k">Poojas / Homams</span>
          <div className="prm-check-grid">
            {choices.map((c) => (
              <label key={c} className="prm-check">
                <input type="checkbox" checked={poojas.includes(c)}
                  onChange={() => setPoojas((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]))} />
                {c === OTHER_CHOICE ? 'Other (see message)' : c}
              </label>
            ))}
          </div>
          <input className="prm-input" placeholder="Add another (comma-separated)" value={extra} onChange={(e) => setExtra(e.target.value)} />
        </div>
        <label>Name<input className="prm-input" value={f.devotee_name} onChange={set('devotee_name')} /></label>
        <label>Nakshatra
          <select className="prm-input" value={f.nakshatra} onChange={set('nakshatra')}>
            {NAKSHATRAS.map((n) => <option key={n.key} value={n.key}>{nakshatraLabel(n)}</option>)}
          </select>
        </label>
        <label>Phone<input className="prm-input" value={f.phone} onChange={set('phone')} /></label>
        <label>Email<input className="prm-input" type="email" value={f.email} onChange={set('email')} /></label>
        <label>City<input className="prm-input" value={f.city} onChange={set('city')} /></label>
        {f.request_kind === 'request' && (
          <label>Preferred month<input className="prm-input" type="month" value={f.preferred_month} onChange={set('preferred_month')} /></label>
        )}
        <label className="prm-form-wide">Address<textarea className="prm-input prm-textarea" rows={2} value={f.address} onChange={set('address')} /></label>
        <label className="prm-form-wide">Message<textarea className="prm-input prm-textarea" rows={3} value={f.message} onChange={set('message')} /></label>
      </div>
      <div className="prm-right prm-row-gap">
        <button className="prm-btn" onClick={onCancel}>Cancel</button>
        <button className="prm-btn prm-btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save changes'}</button>
      </div>
    </section>
  );
}

// ─── styles ──────────────────────────────────────────────────────────────────

const CSS = `
.prm { font-family: 'Inter', system-ui, sans-serif; color: #0f172a; font-size: 13px; }
.prm *, .prm *::before, .prm *::after { box-sizing: border-box; }
.prm button { font-family: inherit; }
.prm-empty { text-align: center; padding: 56px 20px; color: #94a3b8; font-size: 13px; }
.prm-muted { color: #64748b; font-size: 12px; }
.prm-sub { color: #64748b; font-size: 11.5px; }
.prm-strong { font-weight: 600; }
.prm-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
.prm-nowrap { white-space: nowrap; }
.prm-pad { padding: 16px; }
.prm-row-gap { display: inline-flex; align-items: center; gap: 8px; }
.prm-wrap { flex-wrap: wrap; }
.prm-right { display: flex; justify-content: flex-end; margin-top: 8px; gap: 8px; }

.prm-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; margin-bottom: 14px; }
.prm-card-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 12px 16px; border-bottom: 1px solid #f1f5f9; }

.prm-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 14px; }
.prm-stat { text-align: left; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px 14px; cursor: pointer; display: flex; flex-direction: column; gap: 2px; transition: border-color .15s, box-shadow .15s; border-top: 3px solid #94a3b8; }
.prm-stat:hover { border-color: #cbd5e1; box-shadow: 0 2px 8px rgba(15,23,42,.06); }
.prm-stat-blue { border-top-color: #2563eb; } .prm-stat-amber { border-top-color: #d97706; }
.prm-stat-violet { border-top-color: #7c3aed; } .prm-stat-green { border-top-color: #059669; }
.prm-stat-value { font-size: 22px; font-weight: 700; }
.prm-stat-label { font-size: 12px; color: #64748b; }

.prm-filters { padding: 12px; display: grid; grid-template-columns: 2fr repeat(3, 1fr); gap: 8px; }
.prm-search { grid-column: span 1; }
.prm-status-chips { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.prm-input { width: 100%; padding: 7px 10px; border: 1.5px solid #e2e8f0; border-radius: 8px; font-size: 13px; color: #0f172a; background: #fff; font-family: inherit; outline: none; }
.prm-input:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,.12); }
.prm-input-sm { width: auto; padding: 5px 8px; font-size: 12.5px; }
.prm-textarea { resize: vertical; }
.prm-time { width: 150px; }
.prm-chip { border: 1px solid #e2e8f0; background: #fff; color: #475569; border-radius: 99px; padding: 4px 11px; font-size: 12px; cursor: pointer; font-weight: 500; }
.prm-chip:hover { border-color: #94a3b8; }
.prm-link { border: none; background: none; color: #2563eb; cursor: pointer; font-size: 12.5px; padding: 0; font-weight: 500; }
.prm-link:hover { text-decoration: underline; }

.prm-btn { border: 1.5px solid #e2e8f0; background: #fff; color: #334155; border-radius: 8px; padding: 6px 12px; font-size: 12.5px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: background .15s, border-color .15s; }
.prm-btn:hover:not(:disabled) { border-color: #94a3b8; background: #f8fafc; }
.prm-btn:disabled { opacity: .5; cursor: not-allowed; }
.prm-btn-primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.prm-btn-primary:hover:not(:disabled) { background: #1d4ed8; border-color: #1d4ed8; }
.prm-btn-danger { color: #b91c1c; border-color: #fecaca; }
.prm-btn-danger:hover:not(:disabled) { background: #fef2f2; border-color: #f87171; }

.prm-bulk { position: sticky; top: 8px; z-index: 5; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px; background: #0f172a; color: #fff; border-radius: 12px; padding: 10px 14px; margin-bottom: 14px; box-shadow: 0 8px 24px rgba(15,23,42,.25); }
.prm-bulk-group { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.prm-bulk .prm-input { background: #fff; }
.prm-bulk .prm-link { color: #93c5fd; }
.prm-bulk-clear { margin-left: auto; }

.prm-table-card { overflow: hidden; }
.prm-table-head, .prm-pager { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; padding: 10px 14px; }
.prm-pager { border-top: 1px solid #f1f5f9; }
.prm-pager .prm-input-sm { margin-left: 6px; }
.prm-table-wrap { overflow-x: auto; }
.prm-table { width: 100%; border-collapse: collapse; }
.prm-table th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #64748b; font-weight: 600; padding: 9px 12px; background: #f8fafc; border-top: 1px solid #f1f5f9; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
.prm-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
.prm-table tbody tr { cursor: pointer; transition: background .1s; }
.prm-table tbody tr:hover { background: #f8fafc; }
.prm-table tbody tr.sel { background: #eff6ff; }
.prm-table tbody tr.arch { opacity: .65; }
.prm-sortable { cursor: pointer; user-select: none; }
.prm-sort { color: #cbd5e1; font-size: 10px; } .prm-sort.on { color: #2563eb; }
.prm-cb { width: 36px; }
.prm-cb input { width: 15px; height: 15px; cursor: pointer; }

.prm-badge { display: inline-block; padding: 2px 9px; border-radius: 99px; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.prm-kind { display: inline-block; padding: 1px 7px; border-radius: 5px; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; }
.prm-kind-request { background: #fff7ed; color: #c2410c; }
.prm-kind-interest { background: #ecfdf5; color: #047857; }
.prm-arch-tag { display: inline-block; margin-left: 6px; font-size: 10.5px; color: #64748b; background: #f1f5f9; border-radius: 5px; padding: 1px 6px; }
.prm-tags { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.prm-tag { background: #f1f5f9; color: #334155; border-radius: 6px; padding: 2px 7px; font-size: 11.5px; }
.prm-tag-more { background: #e2e8f0; font-weight: 600; }
.prm-tag-lg { font-size: 12.5px; padding: 4px 10px; background: #eff6ff; color: #1e40af; }
.prm-copy { border: none; background: none; color: #94a3b8; cursor: pointer; font-size: 12px; margin-left: 4px; padding: 0 2px; }
.prm-copy:hover { color: #2563eb; }

.prm-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); z-index: 60; display: flex; justify-content: flex-end; }
.prm-drawer { width: min(560px, 100%); height: 100%; background: #fff; display: flex; flex-direction: column; box-shadow: -12px 0 40px rgba(15,23,42,.2); animation: prm-slide .18s ease-out; }
@keyframes prm-slide { from { transform: translateX(24px); opacity: .6; } to { transform: none; opacity: 1; } }
.prm-drawer-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 16px 20px; border-bottom: 1px solid #e2e8f0; }
.prm-drawer-head h2 { margin: 2px 0 8px; font-size: 18px; font-weight: 700; }
.prm-x { border: none; background: #f1f5f9; border-radius: 8px; width: 32px; height: 32px; cursor: pointer; color: #475569; font-size: 14px; }
.prm-drawer-body { overflow-y: auto; padding: 4px 20px 24px; }
.prm-sec { padding: 16px 0; border-bottom: 1px solid #f1f5f9; }
.prm-sec:last-child { border-bottom: none; }
.prm-sec h3 { margin: 0 0 10px; font-size: 11.5px; text-transform: uppercase; letter-spacing: .06em; color: #64748b; font-weight: 700; }
.prm-sec-head { display: flex; justify-content: space-between; align-items: baseline; }
.prm-kv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; margin-top: 12px; }
.prm-k { display: block; font-size: 11.5px; color: #64748b; margin-bottom: 3px; }
.prm-v { font-size: 13.5px; font-weight: 500; word-break: break-word; }
.prm-v a { color: #1d4ed8; text-decoration: none; }
.prm-message { margin: 10px 0 0; background: #f8fafc; border-radius: 8px; padding: 10px 12px; white-space: pre-wrap; line-height: 1.5; }
.prm-sched { margin-top: 12px; padding: 12px; background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 10px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.prm-sched label { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #64748b; }
.prm-sched .prm-row-gap { grid-column: 1 / -1; }
.prm-history { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.prm-history li { padding-left: 14px; border-left: 2px solid #e2e8f0; }
.prm-danger h3 { color: #b91c1c; }
.prm-del { margin-top: 10px; padding: 12px; border: 1px solid #fecaca; background: #fef2f2; border-radius: 10px; }
.prm-del p { margin: 0 0 8px; }
.prm-form { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 12px; }
.prm-form label { display: flex; flex-direction: column; gap: 4px; font-size: 11.5px; color: #64748b; }
.prm-form-wide { grid-column: 1 / -1; }
.prm-check-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 10px; margin: 4px 0 8px; }
.prm-check { flex-direction: row !important; align-items: center; gap: 6px !important; color: #0f172a !important; font-size: 12.5px !important; }

.prm-ms { position: relative; }
.prm-ms-btn { display: flex; align-items: center; gap: 6px; text-align: left; cursor: pointer; }
.prm-ms-btn.has { border-color: #93c5fd; background: #eff6ff; color: #1e40af; font-weight: 500; }
.prm-ms-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.prm-ms-clear { color: #64748b; font-size: 15px; line-height: 1; padding: 0 2px; border-radius: 4px; }
.prm-ms-clear:hover { color: #b91c1c; background: #fee2e2; }
.prm-ms-caret { color: #64748b; font-size: 11px; }
.prm-ms-pop { position: absolute; z-index: 20; top: calc(100% + 4px); left: 0; min-width: 100%; width: max-content; max-width: 340px; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 12px 32px rgba(15,23,42,.16); padding: 8px; }
.prm-ms-find { width: 100%; margin-bottom: 6px; }
.prm-ms-actions { display: flex; justify-content: space-between; padding: 2px 4px 6px; border-bottom: 1px solid #f1f5f9; margin-bottom: 4px; }
.prm-ms-list { max-height: 280px; overflow-y: auto; display: flex; flex-direction: column; }
.prm-ms-opt { display: flex; align-items: center; gap: 8px; padding: 6px 6px; border-radius: 6px; cursor: pointer; font-size: 13px; }
.prm-ms-opt:hover { background: #f1f5f9; }
.prm-ms-opt input { width: 15px; height: 15px; cursor: pointer; }
.prm-ms-none { padding: 8px 6px; margin: 0; }

@media (max-width: 900px) {
  .prm-filters { grid-template-columns: 1fr 1fr; }
  .prm-search { grid-column: 1 / -1; }
}
@media (max-width: 560px) {
  .prm-filters, .prm-kv-grid, .prm-form, .prm-sched, .prm-check-grid { grid-template-columns: 1fr; }
}
`;
