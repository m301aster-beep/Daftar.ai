import { useMemo, useState } from "react";
import { Send, RefreshCw, Clock, CalendarClock, Loader2, Undo2 } from "lucide-react";
import { updateContent } from "@/lib/api";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
};

/**
 * الأتمتة المجدولة — نشر تلقائي حقيقي:
 * العناصر المجدولة تُنشر بواسطة Cloudflare Cron كل 10 دقائق عند وصول موعدها.
 */
export default function AutomationPanel({ items = [], onRefresh }) {
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const scheduled = useMemo(
    () =>
      items
        .filter((item) => item.status === "scheduled")
        .sort((a, b) => new Date(a.scheduled_at || 0) - new Date(b.scheduled_at || 0)),
    [items]
  );

  const change = async (item, changes) => {
    setBusyId(item.id);
    setError("");
    try {
      await updateContent(item.id, changes);
      await onRefresh?.();
    } catch (changeError) {
      setError(changeError.message || "تعذر تحديث العنصر");
    } finally {
      setBusyId("");
    }
  };

  const reschedule = (item) => {
    const value = window.prompt("موعد النشر الجديد (مثال: 2026-11-30 09:00)", "");
    if (!value) return;
    const date = new Date(value.replace(" ", "T"));
    if (Number.isNaN(date.getTime())) {
      setError("صيغة التاريخ غير صحيحة");
      return;
    }
    change(item, { status: "scheduled", scheduled_at: date.toISOString() });
  };

  return (
    <div className="rounded-2xl bg-ink-800/50 border border-white/5 shadow-card overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-iris-500/20 to-sky-500/20 border border-white/5 flex items-center justify-center">
            <RefreshCw className="w-[18px] h-[18px] text-iris-400" strokeWidth={2} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">الأتمتة المجدولة</h3>
            <p className="text-[11px] text-slate-400">
              {scheduled.length ? `${scheduled.length} عنصر في انتظار النشر` : "لا يوجد نشر مجدول"}
            </p>
          </div>
        </div>
        <span className="flex items-center gap-1 text-[10px] text-slate-500">
          <Clock className="w-3 h-3" />
          كل 10 دقائق
        </span>
      </div>

      {error && <p className="px-5 py-2 text-[11px] text-amber-300 bg-amber-400/10 border-b border-amber-400/20">{error}</p>}

      <div className="p-3 space-y-2">
        {scheduled.map((item) => (
          <div key={item.id} className="group flex items-center gap-3 px-3 py-3 rounded-xl bg-ink-850/40 border border-white/5 hover:border-white/10 transition">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-iris-500/15 text-iris-400">
              <CalendarClock className="w-[18px] h-[18px]" strokeWidth={2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-100 truncate">{item.title}</p>
              <p className="flex items-center gap-1 text-[10px] text-slate-500 mt-1">
                <Clock className="w-3 h-3" />
                ينشر {formatDate(item.scheduled_at)}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => change(item, { status: "published" })} disabled={busyId === item.id} className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-white/5" aria-label="نشر الآن">
                {busyId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
              <button onClick={() => reschedule(item)} className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-white/5" aria-label="تغيير الموعد">
                <CalendarClock className="w-4 h-4" />
              </button>
              <button onClick={() => change(item, { status: "draft" })} disabled={busyId === item.id} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-white/5" aria-label="إلغاء الجدولة">
                <Undo2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {!scheduled.length && (
          <p className="px-3 py-6 text-center text-[11px] text-slate-500">
            جدول أي محتوى من الأرشيف ليُنشر تلقائيًا في الموعد الذي تختاره.
          </p>
        )}
      </div>
    </div>
  );
}
