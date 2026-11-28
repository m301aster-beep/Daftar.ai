import { useEffect, useMemo, useState } from "react";
import { FolderKanban, Trash2, Printer, RefreshCw, CheckSquare, Square } from "lucide-react";
import { listQuestions, deleteQuestion, saveQuestions } from "@/lib/api";
import { printQuestionsPaper } from "@/lib/paper";

export default function QuestionBankPanel({ teacherName = "" }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [selected, setSelected] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const response = await listQuestions({ subject: subject || undefined, grade: grade || undefined });
      setItems(response.data || []);
      setError("");
    } catch (err) {
      setError(err.message || "تعذر تحميل بنك الأسئلة");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, grade]);

  const subjects = useMemo(() => [...new Set(items.map((item) => item.subject).filter(Boolean))], [items]);
  const grades = useMemo(() => [...new Set(items.map((item) => item.grade).filter(Boolean))], [items]);

  const toggle = (id) => setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const remove = async (id) => {
    if (!window.confirm("حذف السؤال من البنك؟")) return;
    try {
      await deleteQuestion(id);
      setSelected((current) => current.filter((item) => item !== id));
      await load();
    } catch (err) {
      setError(err.message || "تعذر حذف السؤال");
    }
  };

  const printSelected = () => {
    const questions = items.filter((item) => selected.includes(item.id));
    if (!questions.length) return;
    printQuestionsPaper({
      questions,
      title: "ورقة أسئلة من بنك الأسئلة",
      teacherName,
      subject: questions[0]?.subject || "",
      grade: questions[0]?.grade || "",
    });
  };

  const selectedQuestions = items.filter((item) => selected.includes(item.id));

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">بنك الأسئلة</h2>
          <p className="mt-1 text-xs text-slate-400">كل سؤال ولّدته في الاستوديو محفوظ هنا. اختر أسئلة واطبع ورقة جاهزة للطباعة في دقيقة.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={subject} onChange={(e) => setSubject(e.target.value)} className="rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-xs text-white outline-none">
            <option value="">كل المواد</option>
            {subjects.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className="rounded-xl border border-white/10 bg-ink-900/60 px-3 py-2 text-xs text-white outline-none">
            <option value="">كل الصفوف</option>
            {grades.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <button onClick={load} className="flex items-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300"><RefreshCw className="h-3.5 w-3.5" /> تحديث</button>
          <button onClick={printSelected} disabled={!selected.length} className="flex items-center gap-1 rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"><Printer className="h-3.5 w-3.5" /> طباعة ({selected.length})</button>
        </div>
      </div>

      {error && <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">{error}</p>}

      <div className="space-y-2">
        {loading && <p className="text-xs text-slate-500">جارٍ التحميل…</p>}
        {!loading && !items.length && (
          <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-xs text-slate-500">
            البنك فاضي. ولّد امتحان من الاستوديو واضغط "حفظ في بنك الأسئلة".
          </p>
        )}
        {items.map((item) => {
          const payload = item.payload || {};
          const isSelected = selected.includes(item.id);
          return (
            <article key={item.id} className={`rounded-xl border p-3 transition ${isSelected ? "border-sky-400/40 bg-sky-500/5" : "border-white/5 bg-ink-800/40"}`}>
              <div className="flex items-start gap-3">
                <button onClick={() => toggle(item.id)} aria-label="اختيار" className="mt-0.5 text-slate-400 hover:text-sky-300">
                  {isSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-100">{payload.stem || payload.question || "سؤال"}</p>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-500">
                    {item.subject && <span>{item.subject}</span>}
                    {item.grade && <span>{item.grade}</span>}
                    {item.topic && <span>{item.topic}</span>}
                    <span>{item.kind === "essay" ? "مقالي" : "اختيار من متعدد"}</span>
                  </div>
                  {Array.isArray(payload.options) && (
                    <p className="mt-1 text-[11px] text-slate-400">{payload.options.map((option, index) => `(${["أ", "ب", "ج", "د"][index] || index + 1}) ${option}`).join("  ")}</p>
                  )}
                </div>
                <button onClick={() => remove(item.id)} aria-label="حذف" className="rounded-lg p-1 text-slate-600 hover:text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedQuestions.length > 0 && (
        <p className="text-[11px] text-slate-500">مختار: {selectedQuestions.length} سؤال — الطباعة تفتح ورقة A4 بترويسة المادة والصف ونموذج إجابة في صفحة منفصلة.</p>
      )}
    </section>
  );
}
