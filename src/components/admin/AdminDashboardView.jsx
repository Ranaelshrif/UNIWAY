import React, { useState, useCallback } from 'react';
import { ShieldCheck, RefreshCw, Users, Ticket, History, Search } from 'lucide-react';
import {
  adminGetStats, adminListProfiles, adminSetStatus, adminSetDisabled,
  adminListActivity, adminListTickets, adminUpdateTicket,
  translateAdminError, roleLabel, statusLabel, ticketStatusLabel, actionLabel,
} from './adminService.js';

const fmtDate = (d) => {
  if (!d) return '—';
  try {
    return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(d));
  } catch { return d; }
};

const Parse = ({ loading, error, onRetry, children }) => {
  if (loading) return <div className="py-4 text-center text-[11px] text-[var(--app-text-muted)] flex items-center justify-center gap-2"><RefreshCw size={13} className="animate-spin" /> جارٍ التحميل…</div>;
  if (error) return <div className="py-3 text-[11px] text-red-600 dark:text-red-300 text-center">{error} <button onClick={onRetry} className="underline text-[var(--app-primary)] font-bold">إعادة المحاولة</button></div>;
  return children;
};

export default function AdminDashboardView() {
  const [tab, setTab] = useState('overview');

  return (
    <div className="bg-[var(--app-surface)] rounded-2xl p-4 border border-[var(--app-border)] shadow-xs space-y-3">
      <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--app-border)]">
        <ShieldCheck size={16} className="text-[var(--brand-muted-lavender)]" />
        <span className="text-xs font-black text-[var(--app-text)]">لوحة الإدارة</span>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {[
          { id: 'overview', label: 'النظرة العامة', icon: ShieldCheck },
          { id: 'users', label: 'المستخدمون', icon: Users },
          { id: 'tickets', label: 'التذاكر', icon: Ticket },
          { id: 'log', label: 'السجل', icon: History },
        ].map(({ id, label, icon: Icon }) => (
          <button key={id}
            onClick={() => setTab(id)}
            className={`min-h-[40px] py-2 rounded-lg text-[10px] font-bold flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer border ${
              tab === id
                ? 'bg-[var(--brand-muted-lavender)] text-[var(--app-primary-text)] border-transparent'
                : 'bg-[var(--app-bg)] text-[var(--app-text-muted)] border-[var(--app-border)]'
            }`}>
            <Icon size={13} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab />}
      {tab === 'users'    && <UsersTab />}
      {tab === 'tickets'  && <TicketsTab />}
      {tab === 'log'      && <LogTab />}
    </div>
  );
}

/* ========== Overview ========== */
function OverviewTab() {
  const [state, setState] = useState({ loading: true, error: null, stats: null });

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    adminGetStats()
      .then((stats) => setState({ loading: false, error: null, stats }))
      .catch((e) => setState({ loading: false, error: translateAdminError(e.message), stats: null }));
  }, []);
  React.useEffect(() => { load(); }, [load]);

  const rows = state.stats ? [
    ['إجمالي الحسابات', state.stats.total_users],
    ['طلاب', state.stats.students],
    ['هيئة تدريس', state.stats.faculty],
    ['موظفون', state.stats.employees],
    ['بانتظار موافقة', state.stats.pending],
    ['مقبولون', state.stats.approved],
    ['مرفوضون', state.stats.rejected],
    ['حسابات معطّلة', state.stats.disabled],
    ['تذاكر مفتوحة', state.stats.open_tickets],
  ] : [];

  return (
    <div>
      <Parse loading={state.loading} error={state.error} onRetry={load}>
        <div className="grid grid-cols-3 gap-1.5">
          {rows.map(([label, val]) => (
            <div key={label} className={`rounded-lg border p-2 text-center transition-colors ${
              label.includes('بانتظار') || label.includes('مفتوحة')
                ? 'border-amber-300 bg-amber-50/50' : 'border-[var(--app-border)] bg-[var(--app-bg)]'
            }`}>
              <div className="text-base font-black text-[var(--app-text)]">{val}</div>
              <div className="text-[9px] text-[var(--app-text-muted)]">{label}</div>
            </div>
          ))}
        </div>
      </Parse>
    </div>
  );
}

/* ========== Users ========== */
function UsersTab() {
  const [state, setState] = useState({ loading: true, error: null, rows: [] });
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ role: '', status: '' });
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback((searchText, f) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    adminListProfiles({ search: searchText, role: f.role, status: f.status })
      .then((rows) => setState({ loading: false, error: null, rows: rows || [] }))
      .catch((e) => setState({ loading: false, error: translateAdminError(e.message), rows: [] }));
  }, []);

  React.useEffect(() => {
    const t = setTimeout(() => load(search, filters), 250);
    return () => clearTimeout(t);
  }, [search, filters, load]);

  const act = async (fn) => {
    setNotice(null);
    try {
      await fn();
      load(search, filters);
      setNotice({ kind: 'ok', text: 'تمت العملية' });
    } catch (e) {
      setNotice({ kind: 'err', text: translateAdminError(e.message) });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--app-text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="بحث بالاسم / البريد / الكود"
          className="w-full py-2 pr-8 pl-3 rounded-lg border border-[var(--app-border)] bg-[var(--app-bg)] text-[11px] text-[var(--app-text)] outline-none focus:ring-2 focus:ring-[var(--brand-muted-lavender)]/30"
        />
      </div>
      <div className="flex gap-1.5">
        <select value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}
          className="flex-1 py-1.5 px-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-bg)] text-[10px] font-bold">
          <option value="">كل الأدوار</option>
          <option value="student">طالب</option>
          <option value="faculty">هيئة تدريس</option>
          <option value="employee">موظف</option>
        </select>
        <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="flex-1 py-1.5 px-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-bg)] text-[10px] font-bold">
          <option value="">كل الحالات</option>
          <option value="pending">بانتظار موافقة</option>
          <option value="approved">مقبول</option>
          <option value="rejected">مرفوض</option>
        </select>
      </div>

      {notice && (
        <div className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg ${notice.kind === 'ok' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300'}`}>
          {notice.text}
        </div>
      )}

      <Parse loading={state.loading} error={state.error} onRetry={() => load(search, filters)}>
        {state.rows.length === 0 ? (
          <div className="py-4 text-center text-[10px] text-[var(--app-text-muted)]">لا نتائج</div>
        ) : state.rows.map((u) => (
          <UserRow
            key={u.id} u={u}
            busy={busyId === u.id}
            onApprove={(reason) => { setBusyId(u.id); act(() => adminSetStatus(u.id, 'approved', reason)); }}
            onReject={(reason) => { setBusyId(u.id); act(() => adminSetStatus(u.id, 'rejected', reason)); }}
            onDisable={(reason) => { setBusyId(u.id); act(() => adminSetDisabled(u.id, true, reason)); }}
            onEnable={() => { setBusyId(u.id); act(() => adminSetDisabled(u.id, false)); }}
          />
        ))}
      </Parse>
    </div>
  );
}

function UserRow({ u, busy, onApprove, onReject, onDisable, onEnable }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const pending = u.account_status === 'pending';
  const disabled = u.account_disabled;

  return (
    <div className={`rounded-xl border p-2.5 space-y-1.5 transition-colors ${disabled ? 'border-red-200 bg-red-50/40' : 'border-[var(--app-border)] bg-[var(--app-bg)]'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-black text-[var(--app-text)] truncate">{u.full_name || u.display_name || '—'}</p>
          <p dir="ltr" className="text-[10px] text-[var(--app-text-muted)] truncate">{u.email}</p>
          {u.student_code && <p className="text-[9px] text-[var(--app-text-muted)]">كود الطالب: {u.student_code}</p>}
          {u.disabled_reason && disabled && <p className="text-[9px] text-red-600">سبب التعطيل: {u.disabled_reason}</p>}
        </div>
        <div className="flex flex-col items-end gap-0.5 shrink-0">
          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[var(--brand-muted-lavender)]/15 text-[var(--brand-deep-ink)] dark:text-[var(--brand-muted-lavender)]">{roleLabel[u.role]}</span>
          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
            u.account_status === 'approved' ? 'bg-emerald-100 text-emerald-700'
            : u.account_status === 'rejected' ? 'bg-red-100 text-red-600'
            : 'bg-amber-100 text-amber-700'
          }`}>{statusLabel[u.account_status]}</span>
          {!u.email_confirmed && <span className="text-[8px] text-amber-600">بريد غير مُؤكّد</span>}
          {disabled && <span className="text-[8px] text-red-600 font-bold">معطّل</span>}
        </div>
      </div>

      {busy ? (
        <div className="text-center text-[10px] text-[var(--app-text-muted)] py-1">جارٍ التنفيذ…</div>
      ) : (
        <>
          {(pending || u.account_status === 'rejected') && (
            <div className="flex gap-1.5">
              <button onClick={() => onApprove(reason)} className="flex-1 min-h-[40px] rounded-lg bg-emerald-600 text-[var(--app-primary-text)] text-[10px] font-bold active:scale-95">موافقة</button>
              {pending && (
                <button onClick={() => onReject(reason)} className="flex-1 min-h-[40px] rounded-lg bg-red-600 text-[var(--app-primary-text)] text-[10px] font-bold active:scale-95">رفض</button>
              )}
            </div>
          )}
          <button onClick={() => setOpen((o) => !o)} className="text-[9px] text-[var(--app-primary)] font-bold underline">
            {open ? 'إلغاء' : !disabled ? 'تعطيل الحساب…' : 'تفعيل الحساب'}
          </button>
          {open && !disabled && (
            <div className="flex gap-1.5">
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="سبب التعطيل (اختياري)"
                className="flex-1 py-1.5 px-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-bg)] text-[10px]" />
              <button onClick={() => onDisable(reason)} className="min-h-[40px] px-3 rounded-lg bg-red-600 text-[var(--app-primary-text)] text-[10px] font-bold">تعطيل</button>
            </div>
          )}
          {open && disabled && (
            <button onClick={() => onEnable()} className="min-h-[40px] px-3 rounded-lg bg-emerald-600 text-[var(--app-primary-text)] text-[10px] font-bold">تفعيل</button>
          )}
        </>
      )}
    </div>
  );
}

/* ========== Tickets ========== */
function TicketsTab() {
  const [state, setState] = useState({ loading: true, error: null, rows: [] });
  const [busyId, setBusyId] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [reply, setReply] = useState('');
  const [notice, setNotice] = useState(null);

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    adminListTickets()
      .then((rows) => setState({ loading: false, error: null, rows: rows || [] }))
      .catch((e) => setState({ loading: false, error: translateAdminError(e.message), rows: [] }));
  }, []);
  React.useEffect(() => { load(); }, [load]);

  const act = async (id, status) => {
    setBusyId(id); setNotice(null);
    try {
      await adminUpdateTicket(id, status, reply || null);
      load();
      setReply('');
      setNotice({ kind: 'ok', text: 'تم تحديث التذكرة' });
    } catch (e) {
      setNotice({ kind: 'err', text: translateAdminError(e.message) });
    } finally { setBusyId(null); }
  };

  return (
    <div className="space-y-2">
      {notice && (
        <div className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg ${notice.kind === 'ok' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300'}`}>{notice.text}</div>
      )}
      <Parse loading={state.loading} error={state.error} onRetry={load}>
        {state.rows.length === 0 ? (
          <div className="py-4 text-center text-[10px] text-[var(--app-text-muted)]">لا تذاكر</div>
        ) : state.rows.map((t) => (
          <div key={t.id} className="rounded-xl border border-[var(--app-border)] bg-[var(--app-bg)] p-2.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                t.status === 'new' ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' : t.status === 'resolved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300'
              }`}>{ticketStatusLabel[t.status]}</span>
              <span className="text-[9px] text-[var(--app-text-muted)]">{fmtDate(t.created_at)}</span>
            </div>
            <p className="text-[10px] text-[var(--app-text)] whitespace-pre-wrap leading-relaxed">{t.message}</p>
            <p dir="ltr" className="text-[9px] text-[var(--app-text-muted)]">{t.contact}</p>
            {t.admin_reply && <p className="text-[9px] bg-[var(--brand-muted-lavender)]/10 rounded p-1.5 text-[var(--app-text)]">رد الإدارة: {t.admin_reply}</p>}
            {busyId === t.id ? (
              <div className="text-center text-[10px] text-[var(--app-text-muted)]">جارٍ التنفيذ…</div>
            ) : t.status !== 'resolved' ? (
              openId === t.id ? (
                <div className="space-y-1.5">
                  <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={2} placeholder="رد الإدارة (اختياري)"
                    className="w-full py-1.5 px-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-bg)] text-[10px]" />
                  <div className="flex gap-1.5">
                    <button onClick={() => act(t.id, 'in_review')} className="flex-1 min-h-[40px] rounded-lg bg-sky-600 text-[var(--app-primary-text)] text-[10px] font-bold">قيد المراجعة</button>
                    <button onClick={() => act(t.id, 'resolved')} className="flex-1 min-h-[40px] rounded-lg bg-emerald-600 text-[var(--app-primary-text)] text-[10px] font-bold">حُلّت</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => { setOpenId(t.id); setReply(t.admin_reply || ''); }} className="text-[9px] text-[var(--app-primary)] font-bold underline">معالجة…</button>
              )
            ) : null}
          </div>
        ))}
      </Parse>
    </div>
  );
}

/* ========== Log ========== */
function LogTab() {
  const [state, setState] = useState({ loading: true, error: null, rows: [] });

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    adminListActivity(100)
      .then((rows) => setState({ loading: false, error: null, rows: rows || [] }))
      .catch((e) => setState({ loading: false, error: translateAdminError(e.message), rows: [] }));
  }, []);
  React.useEffect(() => { load(); }, [load]);

  return (
    <Parse loading={state.loading} error={state.error} onRetry={load}>
      {state.rows.length === 0 ? (
        <div className="py-4 text-center text-[10px] text-[var(--app-text-muted)]">السجل فارغ</div>
      ) : state.rows.map((l) => (
        <div key={l.id} className="rounded-xl border border-[var(--app-border)] bg-[var(--app-bg)] p-2.5 space-y-0.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-[var(--app-text)]">{actionLabel[l.action] || l.action}</span>
            <span className="text-[9px] text-[var(--app-text-muted)]">{fmtDate(l.created_at)}</span>
          </div>
          <p className="text-[9px] text-[var(--app-text-muted)]">بواسطة: {l.admin_name || l.admin_id?.slice(0, 8)}</p>
          {l.target_name && <p className="text-[9px] text-[var(--app-text-muted)]">على: {l.target_name}</p>}
          {l.details?.reason && <p className="text-[9px] text-amber-700">السبب: {l.details.reason}</p>}
          {l.details?.from && <p className="text-[9px] text-[var(--app-text-muted)]">من “{statusLabel[l.details.from] || l.details.from}” إلى “{statusLabel[l.details.to] || l.details.to}”</p>}
        </div>
      ))}
    </Parse>
  );
}
