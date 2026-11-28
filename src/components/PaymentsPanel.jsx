import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  Plus,
  Check,
  Loader2,
  MessageCircle,
  Printer,
  Trash2,
  TrendingUp,
  AlertTriangle,
  Coins,
} from "lucide-react";
import { listPayments, createPayment, updatePayment, deletePayment, listGroups } from "@/lib/api";
import { whatsappLink, paymentMessage } from "@/lib/wa";

const currentPeriod = () => new Date().toISOString().slice(0, 7);

const statusStyles = {
  paid: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
  partial: "bg-amber-500/15 text-amber-300 border-amber-400/30",
  unpaid: "bg-rose-500/15 text-rose-300 border-rose-400/30",
};
const statusLabels = { paid: "مدفوع", partial: "جزئي", unpaid: "غير مدفوع" };

export default function PaymentsPanel({ students = [], teacherName = "" }) {
  const [period, setPeriod] = useState(currentPeriod());
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState({ expected: 0, collected: 0, outstanding: 0 });
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ student_id: "", group_id: "", amount: "", method: "cash", note: "" });

  const load = async (value = period) => {
    setLoading(true);
    try {
      const response = await listPayments(value);
      setRows(response.data || []);
      setTotals(response.totals || { expected: 0, collected: 0, outstanding: 0 });
      setError("");
    } catch (err) {
      setError(err.message || "تعذر تحميل التحصيل");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(period);
    listGroups().then((response) => setGroups(response.data || [])).catch(() => setGroups([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load(period);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const suggestAmount = (groupId) => {
    const group = groups.find((item) => item.id === groupId);
    return group && Number(group.monthly_fee) > 0 ? String(Number(group.monthly_fee)) : "";
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.student_id || busyId) return;
    setBusyId("new");
    try {
      const amount = Number(form.amount) || 0;
      await createPayment({
        student_id: form.student_id,
        group_id: form.group_id || null,
        period,
        amount,
        paid_amount: amount,
        status: "paid",
        method: form.method,
        note: form.note,
      });
      setForm({ student_id: "", group_id: "", amount: "", method: "cash", note: "" });
      setShowForm(false);
      await load(period);
    } catch (err) {
      setError(err.message || "تعذر تسجيل الدفعة");
    } finally {
      setBusyId("");
    }
  };

  const markPaid = async (row) => {
    setBusyId(row.id);
    try {
      await updatePayment(row.id, { paid_amount: Number(row.amount), status: "paid" });
      await load(period);
    } catch (err) {
      setError(err.message || "تعذر تحديث الدفعة");
    } finally {
      setBusyId("");
    }
  };

  const remove = async (row) => {
    if (!window.confirm(`حذف دفعة ${row.student_name || ""}؟`)) return;
    try {
      await deletePayment(row.id);
      await load(period);
    } catch (err) {
      setError(err.message || "تعذر حذف الدفعة");
    }
  };

  const printReceipt = (row) => {
    const win = window.open("", "_blank", "width=520,height=640");
    if (!win) return;
    const remaining = Number(row.amount) - Number(row.paid_amount);
    win.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>إيصال</title>
      <style>body{font-family:Arial,Helvetica,sans-serif;padding:28px;color:#111}h1{font-size:18px;margin:0 0 4px}
      .muted{color:#666;font-size:12px}table{width:100%;margin-top:18px;border-collapse:collapse;font-size:13px}
      td{padding:8px 4px;border-bottom:1px solid #eee}.big{font-size:22px;font-weight:bold;margin-top:14px}
      .box{border:1px solid #ddd;border-radius:10px;padding:16px;margin-top:14px}</style></head><body>
      <h1>إيصال سداد</h1><div class="muted">${teacherName || "المدرس"} — ${new Date().toLocaleDateString("ar-EG")}</div>
      <div class="box">
        <table>
          <tr><td>الطالب</td><td>${row.student_name || ""}</td></tr>
          <tr><td>المجموعة</td><td>${row.group_name || "—"}</td></tr>
          <tr><td>الشهر</td><td>${row.period || period}</td></tr>
          <tr><td>المطلوب</td><td>${Number(row.amount).toLocaleString("ar-EG")} جنيه</td></tr>
          <tr><td>المدفوع</td><td>${Number(row.paid_amount).toLocaleString("ar-EG")} جنيه</td></tr>
          <tr><td>المتبقي</td><td>${remaining.toLocaleString("ar-EG")} جنيه</td></tr>
          <tr><td>طريقة الدفع</td><td>${row.method || "نقدي"}</td></tr>
        </table>
        <div class="big">الإجمالي المدفوع: ${Number(row.paid_amount).toLocaleString("ar-EG")} جنيه</div>
      </div>
      <p class="muted" style="margin-top:22px">شكراً لالتزامكم — ${teacherName || "إدارة المجموعة"}</p>
      </body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  const collectedPercent = useMemo(() => {
    const expected = Number(totals.expected) || 0;
    const collected = Number(totals.collected) || 0;
    return expected > 0 ? Math.round((collected / expected) * 100) : 0;
  }, [totals]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">التحصيل والمدفوعات</h2>
          <p className="mt-1 text-xs text-slate-400">سجّل الاشتراكات، اعرف المتأخرات، اطبع إيصال، وابعت تذكير واتساب لولي الأمر.</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} className="rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-xs text-white outline-none focus:border-sky-400/50" />
          <button onClick={() => setShowForm((value) => !value)} className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sky-400">
            <Plus className="h-4 w-4" /> دفعة جديدة
          </button>
        </div>
      </div>

      {error && <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">{error}</p>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/5 bg-ink-800/50 p-4">
          <div className="flex items-center gap-2 text-[11px] text-slate-400"><Coins className="h-3.5 w-3.5" /> المطلوب</div>
          <p className="mt-2 text-xl font-extrabold text-white">{Number(totals.expected).toLocaleString("ar-EG")} ج</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-ink-800/50 p-4">
          <div className="flex items-center gap-2 text-[11px] text-slate-400"><TrendingUp className="h-3.5 w-3.5" /> المحصّل ({collectedPercent}%)</div>
          <p className="mt-2 text-xl font-extrabold text-emerald-300">{Number(totals.collected).toLocaleString("ar-EG")} ج</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-ink-800/50 p-4">
          <div className="flex items-center gap-2 text-[11px] text-slate-400"><AlertTriangle className="h-3.5 w-3.5" /> المتأخرات</div>
          <p className="mt-2 text-xl font-extrabold text-rose-300">{Number(totals.outstanding).toLocaleString("ar-EG")} ج</p>
        </div>
      </div>

      {showForm && (
        <form onSubmit={submit} className="grid grid-cols-1 gap-3 rounded-2xl border border-white/5 bg-ink-800/50 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-[11px] text-slate-400">
            الطالب
            <select value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} required className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50">
              <option value="">اختر الطالب</option>
              {students.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
            </select>
          </label>
          <label className="text-[11px] text-slate-400">
            المجموعة
            <select value={form.group_id} onChange={(e) => setForm({ ...form, group_id: e.target.value, amount: form.amount || suggestAmount(e.target.value) })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50">
              <option value="">بدون مجموعة</option>
              {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
          </label>
          <label className="text-[11px] text-slate-400">
            المبلغ (جنيه)
            <input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" required className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
          </label>
          <label className="text-[11px] text-slate-400">
            طريقة الدفع
            <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50">
              <option value="cash">نقدي</option>
              <option value="vodafone">فودافون كاش</option>
              <option value="instapay">إنستاباي</option>
              <option value="bank">تحويل بنكي</option>
            </select>
          </label>
          <label className="text-[11px] text-slate-400 sm:col-span-2">
            ملاحظة
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="اختياري" className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
          </label>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <button type="submit" disabled={busyId === "new"} className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sky-400 disabled:opacity-60">
              {busyId === "new" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} تسجيل الدفعة
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-slate-300">إلغاء</button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-white/5 bg-ink-800/40">
        <table className="w-full text-right text-xs">
          <thead className="text-[11px] text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">الطالب</th>
              <th className="px-4 py-3 font-medium">المجموعة</th>
              <th className="px-4 py-3 font-medium">المطلوب</th>
              <th className="px-4 py-3 font-medium">المدفوع</th>
              <th className="px-4 py-3 font-medium">الحالة</th>
              <th className="px-4 py-3 font-medium">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">جارٍ التحميل…</td></tr>}
            {!loading && !rows.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">لا توجد دفعات مسجلة لهذا الشهر.</td></tr>}
            {rows.map((row) => {
              const remaining = Number(row.amount) - Number(row.paid_amount);
              return (
                <tr key={row.id} className="border-t border-white/5">
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-100">{row.student_name || "—"}</p>
                    <p className="text-[10px] text-slate-500">{row.guardian_phone || "لا يوجد رقم"}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-400">{row.group_name || "—"}</td>
                  <td className="px-4 py-3 text-slate-300">{Number(row.amount).toLocaleString("ar-EG")} ج</td>
                  <td className="px-4 py-3 text-slate-300">{Number(row.paid_amount).toLocaleString("ar-EG")} ج</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-lg border px-2 py-1 text-[10px] font-bold ${statusStyles[row.status] || statusStyles.unpaid}`}>{statusLabels[row.status] || row.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1">
                      {row.status !== "paid" && (
                        <button onClick={() => markPaid(row)} disabled={busyId === row.id} className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300 disabled:opacity-50">
                          {busyId === row.id ? "…" : "تم الدفع"}
                        </button>
                      )}
                      <button onClick={() => printReceipt(row)} className="flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[10px] text-slate-300"><Printer className="h-3 w-3" /> إيصال</button>
                      {row.guardian_phone && (
                        <a
                          href={whatsappLink(row.guardian_phone, paymentMessage({ studentName: row.student_name, period: row.period || period, amount: Number(row.paid_amount), remaining, teacherName }))}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300"
                        >
                          <MessageCircle className="h-3 w-3" /> {remaining > 0 ? "تذكير" : "شكر"}
                        </a>
                      )}
                      <button onClick={() => remove(row)} aria-label="حذف" className="rounded-lg p-1 text-slate-600 hover:text-rose-300"><Trash2 className="h-3 w-3" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
