import { useMemo, useState } from "react";
import {
  Search,
  FileText,
  BookOpen,
  ClipboardList,
  Send,
  Archive,
  Clock,
  X,
  Loader2,
  Eye,
  CalendarClock,
  FolderOpen,
} from "lucide-react";
import { updateContent } from "@/lib/api";

const kindMeta = {
  exam: { label: "اختبار", Icon: FileText, accent: "text-sky-400 bg-sky-500/10" },
  lesson: { label: "تحضير درس", Icon: BookOpen, accent: "text-iris-400 bg-iris-500/10" },
  worksheet: { label: "ورقة عمل", Icon: ClipboardList, accent: "text-emerald-400 bg-emerald-500/10" },
  resource: { label: "مورد", Icon: FolderOpen, accent: "text-slate-300 bg-white/5" },
  announcement: { label: "إعلان", Icon: Send, accent: "text-amber-400 bg-amber-500/10" },
};

const statusMeta = {
  draft: { label: "مسودة", className: "bg-slate-500/10 text-slate-300 border-slate-500/20" },
  published: { label: "منشور", className: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" },
  scheduled: { label: "مجدول", className: "bg-sky-500/10 text-sky-300 border-sky-500/20" },
  archived: { label: "مؤرشف", className: "bg-amber-500/10 text-amber-300 border-amber-500/20" },
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
};

function bodyToText(body) {
  if (!body) return "";
  try {
    const parsed = JSON.parse(body);
    const lines = [];
    if (parsed.meta?.title) lines.push(parsed.meta.title);
    if (parsed.meta?.subject || parsed.meta?.grade) lines.push([parsed.meta?.subject, parsed.meta?.grade].filter(Boolean).join(" — "));
    if (Array.isArray(parsed.mcqs)) {
      lines.push("");
      parsed.mcqs.forEach((item, index) => {
        lines.push(`${index + 1}) ${item.question || item.text || ""}`);
        (item.options || []).forEach((option, optionIndex) => lines.push(`   ${["أ", "ب", "ج", "د"][optionIndex] || optionIndex + 1}) ${option}`));
        if (item.answer) lines.push(`   الإجابة: ${item.answer}`);
      });
    }
    if (Array.isArray(parsed.essays)) {
      lines.push("");
      parsed.essays.forEach((item, index) => lines.push(`${index + 1}) ${item.question || item.text || ""}`));
    }
    if (Array.isArray(parsed.steps)) {
      lines.push("");
      parsed.steps.forEach((step, index) => lines.push(`${index + 1}) ${typeof step === "string" ? step : step.title || step.text || ""}`));
    }
    if (Array.isArray(parsed.items)) {
      lines.push("");
      parsed.items.forEach((item, index) => lines.push(`${index + 1}) ${typeof item === "string" ? item : item.title || item.text || ""}`));
    }
    if (!lines.length) return JSON.stringify(parsed, null, 2);
    return lines.join("\n");
  } catch {
    return body;
  }
}

/**
 * مكتبة المحتوى — الأرشيف الحقيقي من /api/content:
 * نشر، جدولة، أرشفة، ومعاينة المحتوى المحفوظ.
 */
export default function ContentLibrary({ items = [], onRefresh }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [kind, setKind] = useState("all");
  const [preview, setPreview] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus = status === "all" || item.status === status;
      const matchesKind = kind === "all" || item.kind === kind;
      const matchesQuery = !term || [item.title, item.description].filter(Boolean).some((value) => String(value).toLowerCase().includes(term));
      return matchesStatus && matchesKind && matchesQuery;
    });
  }, [items, kind, query, status]);

  const change = async (item, changes) => {
    setBusyId(item.id);
    setError("");
    try {
      await updateContent(item.id, changes);
      await onRefresh?.();
    } catch (changeError) {
      setError(changeError.message || "تعذر تحديث المحتوى");
    } finally {
      setBusyId("");
    }
  };

  const schedule = (item) => {
    const value = window.prompt("موعد النشر (مثال: 2026-11-30 09:00)", "");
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-white/5">
        <div>
          <h3 className="text-sm font-bold text-white">المحفوظات</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">{items.length} عنصر محفوظ في مساحتك</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="بحث في العنوان"
              className="w-40 sm:w-52 rounded-lg bg-ink-900/60 border border-white/5 pr-8 pl-3 py-2 text-xs text-white outline-none focus:border-sky-400/40"
            />
          </div>
          <select value={kind} onChange={(event) => setKind(event.target.value)} className="rounded-lg bg-ink-900/60 border border-white/5 px-3 py-2 text-xs text-slate-200 outline-none focus:border-sky-400/40">
            <option value="all">كل الأنواع</option>
            {Object.entries(kindMeta).map(([value, meta]) => (
              <option key={value} value={value}>{meta.label}</option>
            ))}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg bg-ink-900/60 border border-white/5 px-3 py-2 text-xs text-slate-200 outline-none focus:border-sky-400/40">
            <option value="all">كل الحالات</option>
            {Object.entries(statusMeta).map(([value, meta]) => (
              <option key={value} value={value}>{meta.label}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <p className="px-5 py-2 text-[11px] text-amber-300 bg-amber-400/10 border-b border-amber-400/20">{error}</p>}

      <div className="divide-y divide-white/5">
        {rows.map((item) => {
          const meta = kindMeta[item.kind] || kindMeta.resource;
          const state = statusMeta[item.status] || statusMeta.draft;
          const Icon = meta.Icon;
          return (
            <div key={item.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${meta.accent}`}>
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-medium text-slate-100 truncate">{item.title}</p>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${state.className}`}>{state.label}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {meta.label} · آخر تحديث {formatDate(item.updated_at)}
                  {item.status === "scheduled" && item.scheduled_at ? ` · ينشر ${formatDate(item.scheduled_at)}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => setPreview(item)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5" aria-label="معاينة">
                  <Eye className="w-4 h-4" />
                </button>
                {item.status !== "published" && (
                  <button onClick={() => change(item, { status: "published" })} disabled={busyId === item.id} className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-white/5" aria-label="نشر">
                    {busyId === item.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </button>
                )}
                {item.status !== "scheduled" && (
                  <button onClick={() => schedule(item)} className="p-1.5 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-white/5" aria-label="جدولة">
                    <CalendarClock className="w-4 h-4" />
                  </button>
                )}
                {item.status !== "archived" && (
                  <button onClick={() => change(item, { status: "archived" })} disabled={busyId === item.id} className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-white/5" aria-label="أرشفة">
                    <Archive className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {!rows.length && (
          <div className="px-5 py-12 text-center text-xs text-slate-500">
            <Clock className="w-5 h-5 mx-auto mb-2 text-slate-600" />
            {items.length ? "لا يوجد محتوى مطابق للتصفية." : "لا يوجد محتوى محفوظ بعد — أنشئ اختبارًا أو تحضير درس من الاستوديو ثم اضغط حفظ."}
          </div>
        )}
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-8">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-ink-800 border border-white/10">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">{preview.title}</h3>
                <p className="text-[11px] text-slate-500">{kindMeta[preview.kind]?.label || preview.kind} · {statusMeta[preview.status]?.label || preview.status}</p>
              </div>
              <button onClick={() => setPreview(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto text-sm leading-7 text-slate-200 whitespace-pre-wrap" dir="auto">
              {bodyToText(preview.body) || "لا يوجد محتوى محفوظ لهذا العنصر."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
