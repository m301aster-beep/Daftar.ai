import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Archive,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleSlash,
  X,
  Loader2,
} from "lucide-react";
import { archiveStudent, createStudent, updateStudent } from "@/lib/api";

const statusStyles = {
  active: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  inactive: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  archived: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};
const statusLabels = { active: "نشط", inactive: "موقوف", archived: "مؤرشف" };

const emptyForm = { name: "", email: "", grade: "", guardian_name: "", guardian_phone: "", notes: "" };

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("ar-EG", { dateStyle: "medium" });
};

/**
 * جدول الطلاب — مربوط بواجهة /api/students الحقيقية:
 * إضافة، تعديل، أرشفة، بحث وتصفية حسب الصف.
 */
export default function StudentsTable({ data = [], onRefresh }) {
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState("all");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const perPage = 8;

  const grades = useMemo(() => {
    const set = new Set(data.map((student) => (student.grade || "").trim()).filter(Boolean));
    return Array.from(set).sort();
  }, [data]);

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return data.filter((student) => {
      const matchesGrade = grade === "all" || (student.grade || "").trim() === grade;
      const matchesQuery =
        !term ||
        [student.name, student.email, student.guardian_name, student.guardian_phone, student.grade]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));
      return matchesGrade && matchesQuery;
    });
  }, [data, grade, query]);

  const totalPages = Math.max(1, Math.ceil(rows.length / perPage));
  const current = Math.min(page, totalPages);
  const pageItems = rows.slice((current - 1) * perPage, current * perPage);

  const openCreate = () => {
    setEditing("new");
    setForm(emptyForm);
    setError("");
  };

  const openEdit = (student) => {
    setEditing(student.id);
    setForm({
      name: student.name || "",
      email: student.email || "",
      grade: student.grade || "",
      guardian_name: student.guardian_name || "",
      guardian_phone: student.guardian_phone || "",
      notes: student.notes || "",
    });
    setError("");
  };

  const closeForm = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;
    setBusy(true);
    setError("");
    try {
      if (editing === "new") await createStudent(form);
      else await updateStudent(editing, form);
      closeForm();
      await onRefresh?.();
    } catch (submitError) {
      setError(submitError.message || "تعذر حفظ الطالب");
    } finally {
      setBusy(false);
    }
  };

  const archive = async (student) => {
    setError("");
    try {
      await archiveStudent(student.id);
      await onRefresh?.();
    } catch (archiveError) {
      setError(archiveError.message || "تعذر أرشفة الطالب");
    }
  };

  return (
    <div className="rounded-2xl bg-ink-800/50 border border-white/5 shadow-card overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-white/5">
        <div>
          <h3 className="text-sm font-bold text-white">الطلاب</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {data.length} طالب مسجل في مساحتك
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="بحث بالاسم أو الصف"
              className="w-40 sm:w-52 rounded-lg bg-ink-900/60 border border-white/5 pr-8 pl-3 py-2 text-xs text-white outline-none focus:border-sky-400/40"
            />
          </div>
          <select
            value={grade}
            onChange={(event) => {
              setGrade(event.target.value);
              setPage(1);
            }}
            className="rounded-lg bg-ink-900/60 border border-white/5 px-3 py-2 text-xs text-slate-200 outline-none focus:border-sky-400/40"
          >
            <option value="all">كل الصفوف</option>
            {grades.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <button
            onClick={openCreate}
            className="flex items-center gap-1.5 text-[11px] font-bold text-white px-3 py-2 rounded-lg bg-gradient-to-l from-sky-500 to-iris-500 hover:opacity-90 transition"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            إضافة طالب
          </button>
        </div>
      </div>

      {error && <p className="px-5 py-2 text-[11px] text-amber-300 bg-amber-400/10 border-b border-amber-400/20">{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-right">
          <thead>
            <tr className="border-b border-white/5">
              {["الطالب", "الصف", "ولي الأمر", "واتساب", "الحالة", "أُضيف في", ""].map((head) => (
                <th key={head} className="px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageItems.map((student) => {
              const status = student.status || "active";
              return (
                <tr key={student.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02] transition group">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-500/30 to-iris-500/30 border border-white/5 flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {(student.name || "؟").charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100 whitespace-nowrap">{student.name}</p>
                        {student.email && <p className="text-[11px] text-slate-500 truncate" dir="ltr">{student.email}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">{student.grade || "—"}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">{student.guardian_name || "—"}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap" dir="ltr">{student.guardian_phone || "—"}</td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border ${statusStyles[status] || statusStyles.active}`}>
                      {statusLabels[status] || status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap">{formatDate(student.created_at)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button onClick={() => openEdit(student)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5" aria-label="تعديل">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => archive(student)} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-white/5" aria-label="أرشفة">
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!pageItems.length && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-xs text-slate-500">
                  {data.length ? "لا يوجد طلاب مطابقون للبحث." : "لم تضف أي طالب بعد — ابدأ بإضافة طالب جديد."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
        <p className="text-[11px] text-slate-500">
          عرض {rows.length ? (current - 1) * perPage + 1 : 0}–{Math.min(current * perPage, rows.length)} من {rows.length}
        </p>
        <div className="flex items-center gap-1">
          <button onClick={() => setPage(Math.max(1, current - 1))} disabled={current === 1} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition disabled:opacity-30">
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-[11px] text-slate-400 px-2">{current} / {totalPages}</span>
          <button onClick={() => setPage(Math.min(totalPages, current + 1))} disabled={current === totalPages} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition disabled:opacity-30">
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8">
          <form onSubmit={submit} className="w-full max-w-lg rounded-2xl bg-ink-800 border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{editing === "new" ? "إضافة طالب" : "تعديل بيانات الطالب"}</h3>
              <button type="button" onClick={closeForm} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-[11px] text-slate-400">
                اسم الطالب *
                <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
              </label>
              <label className="text-[11px] text-slate-400">
                الصف
                <input value={form.grade} onChange={(event) => setForm({ ...form, grade: event.target.value })} placeholder="الصف الثالث الإعدادي" className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
              </label>
              <label className="text-[11px] text-slate-400">
                البريد الإلكتروني
                <input type="email" dir="ltr" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
              </label>
              <label className="text-[11px] text-slate-400">
                اسم ولي الأمر
                <input value={form.guardian_name} onChange={(event) => setForm({ ...form, guardian_name: event.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
              </label>
              <label className="text-[11px] text-slate-400">
                واتساب ولي الأمر
                <input type="tel" dir="ltr" value={form.guardian_phone} onChange={(event) => setForm({ ...form, guardian_phone: event.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
              </label>
              <label className="text-[11px] text-slate-400 sm:col-span-2">
                ملاحظات
                <textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} rows={2} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
              </label>
            </div>
            {error && <p className="text-[11px] text-amber-300">{error}</p>}
            <div className="flex items-center justify-end gap-2">
              <button type="button" onClick={closeForm} className="px-4 py-2.5 rounded-xl text-sm text-slate-300 bg-ink-700/40 border border-white/5 hover:bg-ink-700/70">إلغاء</button>
              <button disabled={busy} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-l from-sky-500 to-iris-500 disabled:opacity-60">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CircleCheck className="w-4 h-4" />}
                حفظ
              </button>
            </div>
          </form>
        </div>
      )}

      {!data.length && !editing && (
        <div className="px-5 py-4 border-t border-white/5 flex items-center gap-2 text-[11px] text-slate-500">
          <CircleSlash className="w-3.5 h-3.5" />
          البيانات تُحفظ في قاعدة Neon الخاصة بمساحتك.
        </div>
      )}
    </div>
  );
}
