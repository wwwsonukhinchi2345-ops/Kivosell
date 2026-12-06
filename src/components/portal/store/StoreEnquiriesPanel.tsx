import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, LoaderCircle, MessageSquare, RefreshCw, Search, Phone, MessageCircle } from 'lucide-react';
import { getSupabaseClient } from '../../../lib/supabase';

interface EnquiryItem {
  product_name?: string;
  quantity?: number;
  unit_price?: number;
  currency?: string;
  variant_name?: string | null;
}
interface EnquiryActivity {
  id: string;
  enquiry_id: string;
  activity_type: 'note' | 'call' | 'whatsapp' | 'status_change';
  body: string;
  created_at: string;
}
interface EnquiryRow {
  id: string;
  customer_name: string;
  customer_phone: string;
  business_name: string | null;
  items: EnquiryItem[];
  notes: string;
  created_at: string;
  status: 'new' | 'contacted' | 'converted';
}
function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}
export function StoreEnquiriesPanel() {
  const [rows, setRows] = useState<EnquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryRow['status']>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [activities, setActivities] = useState<EnquiryActivity[]>([]);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingActivityId, setSavingActivityId] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const supabase = await getSupabaseClient();
    if (!supabase) {
      setError('Supabase connection is not available. Please sign in again.');
      setLoading(false);
      return;
    }
    const { data, error: queryError } = await supabase
      .from('store_enquiries')
      .select('id, customer_name, customer_phone, business_name, items, notes, created_at, status')
      .order('created_at', { ascending: false })
      .limit(100);
    if (queryError) {
      setError('Enquiries could not be loaded. Check your sign-in and try again.');
    } else {
      const nextRows = (data ?? []) as EnquiryRow[];
      setRows(nextRows);
      if (nextRows.length) {
        const { data: activityData, error: activityError } = await supabase
          .from('store_enquiry_activities')
          .select('id, enquiry_id, activity_type, body, created_at')
          .in('enquiry_id', nextRows.map((row) => row.id))
          .order('created_at', { ascending: false });
        if (activityError) setError('Enquiry history could not be loaded. Refresh and try again.');
        else setActivities((activityData ?? []) as EnquiryActivity[]);
      } else {
        setActivities([]);
      }
    }
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const updateStatus = async (row: EnquiryRow, status: EnquiryRow['status']) => {
    if (row.status === status || updatingId) return;
    const supabase = await getSupabaseClient();
    if (!supabase) {
      setError('Supabase connection is not available. Please sign in again.');
      return;
    }
    setUpdatingId(row.id);
    setError('');
    const { error: updateError } = await supabase
      .from('store_enquiries')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', row.id);
    if (updateError) {
      setError('Status could not be updated. Please refresh and try again.');
    } else {
      setRows((current) => current.map((item) => item.id === row.id ? { ...item, status } : item));
    }
    setUpdatingId(null);
  };
  const addActivity = async (row: EnquiryRow, activityType: 'note' | 'call' | 'whatsapp') => {
    const body = (draftNotes[row.id] || '').trim();
    if (!body || savingActivityId) return;
    const supabase = await getSupabaseClient();
    if (!supabase) {
      setError('Supabase connection is not available. Please sign in again.');
      return;
    }
    setSavingActivityId(row.id);
    setError('');
    const { data, error: insertError } = await supabase
      .from('store_enquiry_activities')
      .insert({ enquiry_id: row.id, activity_type: activityType, body })
      .select('id, enquiry_id, activity_type, body, created_at')
      .single();
    if (insertError) {
      setError('Follow-up note could not be saved. Please try again.');
    } else {
      setActivities((current) => [data as EnquiryActivity, ...current]);
      setDraftNotes((current) => ({ ...current, [row.id]: '' }));
    }
    setSavingActivityId(null);
  };
  const filteredRows = rows.filter((row) => {
    if (statusFilter !== 'all' && row.status !== statusFilter) return false;
    const itemText = (row.items ?? []).map((item) => item.product_name || '').join(' ');
    const haystack = [row.customer_name, row.customer_phone, row.business_name || '', row.notes || '', itemText].join(' ').toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  });
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white"><MessageSquare className="h-5 w-5 text-[#00C6E8]" /> Customer Enquiries</h2>
          <p className="mt-1 text-sm text-[#94A3B8]">Real enquiries submitted from your published KivoSell storefront.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-sm font-semibold text-white disabled:opacity-60">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>
      {!loading && !error && rows.length > 0 && <div className="flex flex-col gap-3 rounded-xl border border-[#1E2D47] bg-[#101C32] p-3 sm:flex-row sm:items-center sm:justify-between"><label className="flex flex-1 items-center gap-2 rounded-lg border border-[#1E2D47] bg-[#0D1729] px-3"><Search className="h-4 w-4 text-[#64748B]" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, product or note" className="h-10 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#64748B]" /></label><span className="text-xs text-[#94A3B8]">Showing {filteredRows.length} of {rows.length} enquiries</span></div>}
      {!loading && !error && rows.length > 0 && <div className="flex flex-wrap gap-2">
        {([
          ['all', 'All', rows.length],
          ['new', 'New', rows.filter((row) => row.status === 'new').length],
          ['contacted', 'Contacted', rows.filter((row) => row.status === 'contacted').length],
          ['converted', 'Converted', rows.filter((row) => row.status === 'converted').length],
        ] as const).map(([value, label, count]) => <button key={value} type="button" onClick={() => setStatusFilter(value)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${statusFilter === value ? 'border-[#00C6E8] bg-[#1261FF]/20 text-[#00C6E8]' : 'border-[#1E2D47] bg-[#101C32] text-[#94A3B8]'}`}>{label} ({count})</button>)}
      </div>}
      {error && <div role="alert" className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 text-sm text-amber-200"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}
      {loading ? <div className="flex items-center gap-2 p-8 text-sm text-[#94A3B8]"><LoaderCircle className="h-5 w-5 animate-spin" /> Loading enquiries…</div> :
        rows.length === 0 ? <div className="rounded-2xl border border-dashed border-[#334155] bg-[#101C32] p-10 text-center"><MessageSquare className="mx-auto h-8 w-8 text-[#64748B]" /><h3 className="mt-3 font-semibold text-white">No customer enquiries yet</h3><p className="mt-1 text-sm text-[#94A3B8]">New enquiries from your published storefront will appear here.</p></div> :
        filteredRows.length === 0 ? <div className="rounded-xl border border-dashed border-[#334155] p-8 text-center text-sm text-[#94A3B8]">No enquiries match your search.</div> : <div className="space-y-3">{filteredRows.map((row) => (
          <article key={row.id} className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><h3 className="font-semibold text-white">{row.customer_name}</h3><div className="mt-1 flex flex-wrap items-center gap-3"><a href={`tel:${row.customer_phone}`} className="inline-flex items-center gap-1 text-sm text-[#00C6E8]"><Phone className="h-3.5 w-3.5" />{row.customer_phone}</a><a href={`https://wa.me/${row.customer_phone.replace(/\\D/g, '')}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300"><MessageCircle className="h-3.5 w-3.5" />WhatsApp</a></div>{row.business_name && <p className="mt-1 text-xs text-[#94A3B8]">{row.business_name}</p>}</div>
              <div className="flex flex-col items-end gap-2">
                <span className="text-xs text-[#94A3B8]">{formatDate(row.created_at)}</span>
                <select aria-label={`Status for ${row.customer_name}`} value={row.status || 'new'} disabled={updatingId === row.id} onChange={(event) => void updateStatus(row, event.target.value as EnquiryRow['status'])} className="min-h-9 rounded-lg border border-[#1E2D47] bg-[#0D1729] px-2 text-xs font-semibold text-white disabled:opacity-60">
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="converted">Converted</option>
                </select>
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-[#1E2D47] pt-3">
              {(row.items ?? []).map((item, index) => <div key={index} className="flex flex-wrap justify-between gap-2 text-sm"><span className="text-[#CBD5E1]">{item.product_name || 'Product'}{item.variant_name ? ` · ${item.variant_name}` : ''} × {item.quantity ?? 1}</span><span className="text-white">{item.currency || 'INR'} {((Number(item.unit_price) || 0) * (Number(item.quantity) || 1)).toLocaleString('en-IN')}</span></div>)}
            </div>
            {row.notes && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-[#0D1729] p-3 text-sm text-[#CBD5E1]">Note: {row.notes}</p>}
            <div className="mt-4 border-t border-[#1E2D47] pt-3">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#94A3B8]">Follow-up History</h4>
              <div className="mt-2 space-y-2">
                {activities.filter((activity) => activity.enquiry_id === row.id).map((activity) => (
                  <div key={activity.id} className="rounded-lg bg-[#0D1729] px-3 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold capitalize text-[#00C6E8]">{activity.activity_type.replace("_", " ")}</span>
                      <span className="text-[11px] text-[#64748B]">{formatDate(activity.created_at)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[#CBD5E1]">{activity.body}</p>
                  </div>
                ))}
                {activities.every((activity) => activity.enquiry_id !== row.id) && <p className="text-xs text-[#64748B]">No follow-up recorded yet.</p>}
              </div>
              <textarea value={draftNotes[row.id] || ""} onChange={(event) => setDraftNotes((current) => ({ ...current, [row.id]: event.target.value }))} placeholder="Write call summary, WhatsApp update or follow-up note..." rows={2} className="mt-3 w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3 text-sm text-white outline-none placeholder:text-[#64748B] focus:border-[#00C6E8]" />
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" disabled={!draftNotes[row.id]?.trim() || savingActivityId === row.id} onClick={() => void addActivity(row, "note")} className="rounded-lg border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">Save Note</button>
                <button type="button" disabled={!draftNotes[row.id]?.trim() || savingActivityId === row.id} onClick={() => void addActivity(row, "call")} className="rounded-lg border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">Log Call</button>
                <button type="button" disabled={!draftNotes[row.id]?.trim() || savingActivityId === row.id} onClick={() => void addActivity(row, "whatsapp")} className="rounded-lg border border-[#1E2D47] bg-[#0D1729] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">Log WhatsApp</button>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-[#64748B]">Enquiry ID: {row.id.slice(0, 8).toUpperCase()}</p>
          </article>
        ))}</div>}
    </section>
  );
}
