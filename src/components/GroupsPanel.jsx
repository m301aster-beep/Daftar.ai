import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Plus,
  CalendarDays,
  Check,
  X,
  Clock,
  MessageCircle,
  Loader2,
  Save,
  Trash2,
  ChevronDown,
} from "lucide-react";
import {
  listGroups,
  createGroup,
  archiveGroup,
  listGroupStudents,
  enrollStudents,
  removeGroupStudent,
  getAttendance,
  saveAttendance,
} from "@/lib/api";
import { whatsappLink, absenceMessage } from "@/lib/wa";

const statusOptions = [
  { id: "present", label: "حاضر", className: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" },
  { id: "absent", label: "غائب", className: "bg-rose-500/15 text-rose-300 border-rose-400/30" },
  { id: "late", label: "متأخر", className: "bg-amber-500/15 text-amber-300 border-amber-400/30" },
  { id: "excused", label: "بعذر", className: "bg-sky-500/15 text-sky-300 border-sky-400/30" },
];

const emptyGroup = { name: "", subject: "", grade: "", day_of_week: "السبت", time_text: "", capacity: "", monthly_fee: "" };

export default function GroupsPanel({ students = [], teacherName = "" }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyGroup);
  const [busy, setBusy] = useState(false);
  const [activeGroup, setActiveGroup] = useState(null);
  const [roster, setRoster] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [attendance, setAttendance] = useState({});
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState([]);

  const loadGroups = async () => {
    setLoading(true);
    try {
      const response = await listGroups();
      setGroups(response.data || []);
      setError("");
    } catch (err) {
      setError(err.message || "تعذر تحميل المجموعات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const loadRoster = async (group) => {
    try {
      const response = await listGroupStudents(group.id);
      setRoster(response.data || []);
    } catch (err) {
      setError(err.message || "تعذر تحميل طلاب المجموعة");
    }
  };

  const loadAttendance = async (group, day) => {
    try {
      const response = await getAttendance(group.id, day);
      const map = {};
      (response.data || []).forEach((row) => {
        map[row.id] = { status: row.status || "", note: row.note || "", guardian_phone: row.guardian_phone || "" };
      });
      setAttendance(map);
    } catch (err) {
      setError(err.message || "تعذر تحميل الحضور");
    }
  };

  const openGroup = async (group) => {
    setActiveGroup(group);
    setSavedNotice("");
    await loadRoster(group);
    await loadAttendance(group, date);
  };

  const changeDate = async (value) => {
    setDate(value);
    if (activeGroup) await loadAttendance(activeGroup, value);
  };

  const mark = (studentId, status) => {
    setAttendance((current) => ({ ...current, [studentId]: { ...(current[studentId] || {}), status } }));
    setSavedNotice("");
  };

  const markAllPresent = () => {
    const next = { ...attendance };
    roster.forEach((student) => {
      next[student.id] = { ...(next[student.id] || {}), status: "present" };
    });
    setAttendance(next);
    setSavedNotice("");
  };

  const persistAttendance = async () => {
    if (!activeGroup) return;
    setSavingAttendance(true);
    try {
      const entries = roster.map((student) => ({
        student_id: student.id,
        status: attendance[student.id]?.status || "present",
        note: attendance[student.id]?.note || "",
      }));
      await saveAttendance({ group_id: activeGroup.id, date, entries });
      setSavedNotice(`تم حفظ حضور ${entries.length} طالب — ${date}`);
      await loadAttendance(activeGroup, date);
      await loadGroups();
    } catch (err) {
      setError(err.message || "تعذر حفظ الحضور");
    } finally {
      setSavingAttendance(false);
    }
  };

  const submitGroup = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || busy) return;
    setBusy(true);
    try {
      await createGroup({
        ...form,
        capacity: form.capacity === "" ? null : Number(form.capacity),
        monthly_fee: form.monthly_fee === "" ? null : Number(form.monthly_fee),
      });
      setForm(emptyGroup);
      setShowForm(false);
      await loadGroups();
    } catch (err) {
      setError(err.message || "تعذر إنشاء المجموعة");
    } finally {
      setBusy(false);
    }
  };

  const removeGroup = async (group) => {
    if (!window.confirm(`أرشفة مجموعة "${group.name}"؟`)) return;
    try {
      await archiveGroup(group.id);
      if (activeGroup?.id === group.id) setActiveGroup(null);
      await loadGroups();
    } catch (err) {
      setError(err.message || "تعذر أرشفة المجموعة");
    }
  };

  const toggleStudent = (id) => {
    setSelectedStudents((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const enroll = async () => {
    if (!activeGroup || !selectedStudents.length) return;
    try {
      await enrollStudents(activeGroup.id, selectedStudents);
      setSelectedStudents([]);
      setEnrollOpen(false);
      await loadRoster(activeGroup);
      await loadGroups();
    } catch (err) {
      setError(err.message || "تعذر إضافة الطلاب");
    }
  };

  const dropStudent = async (studentId) => {
    if (!activeGroup) return;
    try {
      await removeGroupStudent(activeGroup.id, studentId);
      await loadRoster(activeGroup);
      await loadGroups();
    } catch (err) {
      setError(err.message || "تعذر إزالة الطالب");
    }
  };

  const availableStudents = useMemo(
    () => students.filter((student) => !roster.some((row) => row.id === student.id)),
    [students, roster]
  );

  const absentToday = roster.filter((student) => attendance[student.id]?.status === "absent");

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">المجموعات والحضور</h2>
          <p className="mt-1 text-xs text-slate-400">مجموعات بمواعيد ورسوم، تسجيل حضور بضغطة، ورسالة واتساب جاهزة لولي الأمر عند الغياب.</p>
        </div>
        <button
          onClick={() => setShowForm((value) => !value)}
          className="flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sky-400"
        >
          <Plus className="h-4 w-4" /> مجموعة جديدة
        </button>
      </div>

      {error && <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">{error}</p>}

      {showForm && (
        <form onSubmit={submitGroup} className="grid grid-cols-1 gap-3 rounded-2xl border border-white/5 bg-ink-800/50 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-[11px] text-slate-400">
            اسم المجموعة
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="مجموعة السبت — علوم" className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
          </label>
          <label className="text-[11px] text-slate-400">
            المادة
            <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="العلوم" className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
          </label>
          <label className="text-[11px] text-slate-400">
            الصف
            <input value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })} placeholder="الصف الثالث الإعدادي" className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
          </label>
          <label className="text-[11px] text-slate-400">
            اليوم
            <select value={form.day_of_week} onChange={(e) => setForm({ ...form, day_of_week: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50">
              {["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"].map((day) => <option key={day} value={day}>{day}</option>)}
            </select>
          </label>
          <label className="text-[11px] text-slate-400">
            الميعاد
            <input value={form.time_text} onChange={(e) => setForm({ ...form, time_text: e.target.value })} placeholder="5:00 م" className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
          </label>
          <label className="text-[11px] text-slate-400">
            السعة
            <input value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} inputMode="numeric" placeholder="20" className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
          </label>
          <label className="text-[11px] text-slate-400">
            الاشتراك الشهري (جنيه)
            <input value={form.monthly_fee} onChange={(e) => setForm({ ...form, monthly_fee: e.target.value })} inputMode="decimal" placeholder="300" className="mt-1 w-full rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2.5 text-sm text-white outline-none focus:border-sky-400/50" />
          </label>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <button type="submit" disabled={busy} className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sky-400 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} حفظ المجموعة
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-slate-300">إلغاء</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {loading && <p className="text-xs text-slate-500">جارٍ التحميل…</p>}
        {!loading && !groups.length && (
          <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-xs text-slate-500 lg:col-span-3">لا توجد مجموعات بعد. ابدأ بمجموعة واحدة.</p>
        )}
        {groups.map((group) => (
          <article key={group.id} className={`rounded-2xl border p-4 transition ${activeGroup?.id === group.id ? "border-sky-400/40 bg-sky-500/5" : "border-white/5 bg-ink-800/50"}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">{group.name}</h3>
                <p className="mt-1 text-[11px] text-slate-400">{[group.subject, group.grade].filter(Boolean).join(" · ") || "بدون تفاصيل"}</p>
              </div>
              <button onClick={() => removeGroup(group)} aria-label="أرشفة" className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white/5 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
              <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{group.day_of_week || "—"}</span>
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{group.time_text || "—"}</span>
              <span className="flex items-center gap-1"><Users className="h-3 w-3" />{group.students_count || 0}{group.capacity ? ` / ${group.capacity}` : ""}</span>
              {Number(group.monthly_fee) > 0 && <span>{Number(group.monthly_fee)} ج/شهر</span>}
            </div>
            <button onClick={() => openGroup(group)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl border border-white/10 py-2 text-[11px] font-bold text-slate-200 transition hover:border-sky-400/30 hover:text-sky-300">
              الحضور والطلاب <ChevronDown className="h-3 w-3" />
            </button>
          </article>
        ))}
      </div>

      {activeGroup && (
        <div className="space-y-4 rounded-2xl border border-white/5 bg-ink-800/50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">حضور {activeGroup.name}</h3>
              <p className="mt-1 text-[11px] text-slate-400">{roster.length} طالب في المجموعة</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" value={date} onChange={(e) => changeDate(e.target.value)} className="rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-xs text-white outline-none focus:border-sky-400/50" />
              <button onClick={markAllPresent} className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-300">الكل حاضر</button>
              <button onClick={() => setEnrollOpen((value) => !value)} className="flex items-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-[11px] font-bold text-slate-200"><Plus className="h-3 w-3" /> إضافة طلاب</button>
            </div>
          </div>

          {enrollOpen && (
            <div className="rounded-xl border border-white/5 bg-ink-900/40 p-3">
              <p className="mb-2 text-[11px] text-slate-400">اختر الطلاب لإضافتهم للمجموعة</p>
              <div className="grid max-h-48 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
                {availableStudents.map((student) => (
                  <label key={student.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-slate-300 hover:bg-white/5">
                    <input type="checkbox" checked={selectedStudents.includes(student.id)} onChange={() => toggleStudent(student.id)} />
                    {student.name} <span className="text-slate-500">{student.grade || ""}</span>
                  </label>
                ))}
                {!availableStudents.length && <p className="text-[11px] text-slate-500">كل الطلاب مضافون بالفعل.</p>}
              </div>
              <button onClick={enroll} disabled={!selectedStudents.length} className="mt-2 rounded-xl bg-sky-500 px-3 py-2 text-[11px] font-bold text-white disabled:opacity-50">إضافة ({selectedStudents.length})</button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="text-[11px] text-slate-500">
                <tr>
                  <th className="px-2 py-2 font-medium">الطالب</th>
                  <th className="px-2 py-2 font-medium">الحالة</th>
                  <th className="px-2 py-2 font-medium">واتساب ولي الأمر</th>
                  <th className="px-2 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {roster.map((student) => {
                  const current = attendance[student.id]?.status || "";
                  const phone = student.guardian_phone || attendance[student.id]?.guardian_phone || "";
                  return (
                    <tr key={student.id} className="border-t border-white/5">
                      <td className="px-2 py-2.5">
                        <p className="font-bold text-slate-100">{student.name}</p>
                        <p className="text-[10px] text-slate-500">{student.guardian_name || "ولي الأمر"} {phone ? `· ${phone}` : "· لا يوجد رقم"}</p>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {statusOptions.map((option) => (
                            <button
                              key={option.id}
                              onClick={() => mark(student.id, option.id)}
                              className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition ${current === option.id ? option.className : "border-white/10 text-slate-400 hover:text-slate-200"}`}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        {phone ? (
                          <a
                            href={whatsappLink(phone, absenceMessage({ studentName: student.name, groupName: activeGroup.name, date, teacherName }))}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-300"
                          >
                            <MessageCircle className="h-3 w-3" /> رسالة غياب
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-600">أضف رقم ولي الأمر من الطلاب</span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-left">
                        <button onClick={() => dropStudent(student.id)} aria-label="إزالة" className="rounded-lg p-1 text-slate-600 hover:text-rose-300"><X className="h-3.5 w-3.5" /></button>
                      </td>
                    </tr>
                  );
                })}
                {!roster.length && <tr><td colSpan={4} className="px-2 py-8 text-center text-slate-500">لا يوجد طلاب في هذه المجموعة بعد.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button onClick={persistAttendance} disabled={savingAttendance || !roster.length} className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-sky-400 disabled:opacity-50">
              {savingAttendance ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} حفظ الحضور
            </button>
            {savedNotice && <span className="text-[11px] text-emerald-300">{savedNotice}</span>}
            {absentToday.length > 0 && (
              <span className="text-[11px] text-amber-300">{absentToday.length} غائب اليوم — ابعت رسالة لكل ولي أمر بضغطة.</span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
