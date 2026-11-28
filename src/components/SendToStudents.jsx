import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X, Send, Loader2, Copy, Check, Download, Users, MessageCircle, AlertTriangle } from "lucide-react";
import { listGroups, listGroupStudents, listStudents } from "@/lib/api";
import { buildPaperPdf, sharePdf, savePdf } from "@/lib/pdf";
import { resultText } from "@/lib/paper";

// إرسال الدرس/الاختبار للطلبة: تحميل الملف، مشاركته على واتساب،
// أو فتح محادثة واتساب جاهزة لكل طالب برقم ولي الأمر.

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `20${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("1")) return `20${digits}`;
  return digits;
}

// الـ API بيرجّع { data: [...] } في معظم المسارات، وبيرجّع مصفوفة في بعضها
function asList(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
}

function openExternal(url) {
  const native = typeof window !== "undefined" ? window.DaftarNative : null;
  if (native?.openUrl) {
    native.openUrl(url);
    return;
  }
  window.open(url, "_blank", "noopener");
}

export default function SendToStudents({ open, onClose, result, teacherName = "", schoolName = "", toolLabel = "" }) {
  const [groups, setGroups] = useState([]);
  const [groupId, setGroupId] = useState("");
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [withBody, setWithBody] = useState(false);
  const [busy, setBusy] = useState("");
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");

  const title = result?.meta?.title || toolLabel || "محتوى تعليمي";
  const meta = result?.meta || {};

  // رسالة واتساب الافتراضية
  useEffect(() => {
    if (!open) return;
    const intro = [
      `السلام عليكم 👋`,
      `${toolLabel || "محتوى"} جديد من ${teacherName || "المدرس"}:`,
      `📘 ${title}`,
      [meta.subject, meta.grade].filter(Boolean).join(" — "),
      "",
      "الملف مرفق مع الرسالة (PDF).",
    ];
    setMessage(intro.filter((line, index, all) => !(line === "" && all[index - 1] === "")).join("\n"));
    setNote("");
    setError("");
  }, [open, title, teacherName, toolLabel, meta.subject, meta.grade]);

  // تحميل المجموعات مرة واحدة عند الفتح
  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      try {
        const list = await listGroups();
        if (alive) setGroups(asList(list));
      } catch {
        if (alive) setGroups([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open]);

  // تحميل طلاب المجموعة المختارة (أو كل الطلاب)
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    setError("");
    (async () => {
      try {
        const list = groupId ? await listGroupStudents(groupId) : await listStudents();
        if (alive) setStudents(asList(list));
      } catch (err) {
        if (alive) {
          setStudents([]);
          setError(err?.message || "تعذر تحميل قائمة الطلاب");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, groupId]);

  const finalMessage = useMemo(() => (withBody ? `${message}\n\n${resultText(result)}` : message), [message, withBody, result]);

  const withPhone = students.filter((student) => normalizePhone(student.guardian_phone || student.phone));

  if (!open) return null;

  const makePdf = async () => buildPaperPdf({ result, teacherName, schoolName, suffix: "للطلبة" });

  const handleDownload = async () => {
    if (busy) return;
    setBusy("download");
    setError("");
    try {
      const pdf = await makePdf();
      const where = await savePdf(pdf);
      setNote(where === "device" ? "اتحفظ الملف في مجلد التنزيلات على الموبايل ✅" : "الملف اتنزّل على جهازك ✅");
    } catch (err) {
      setError(err?.message || "تعذر إنشاء ملف PDF");
    } finally {
      setBusy("");
    }
  };

  const handleShare = async () => {
    if (busy) return;
    setBusy("share");
    setError("");
    try {
      const pdf = await makePdf();
      const where = await sharePdf({ ...pdf, text: finalMessage, title });
      setNote(
        where === "device"
          ? "اختار واتساب من قائمة المشاركة، وبعدها الطالب أو المجموعة."
          : where === "share"
            ? "اختار واتساب من قائمة المشاركة وابعت للطالب."
            : "الملف اتنزّل — ارفقه في محادثة واتساب مع الطالب."
      );
    } catch (err) {
      if (String(err?.name) !== "AbortError") setError(err?.message || "تعذر مشاركة الملف");
    } finally {
      setBusy("");
    }
  };

  const handleWhatsApp = (student) => {
    const phone = normalizePhone(student.guardian_phone || student.phone);
    if (!phone) return;
    openExternal(`https://wa.me/${phone}?text=${encodeURIComponent(finalMessage)}`);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(finalMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("المتصفح منع النسخ التلقائي — امسك النص وانسخه يدويًا.");
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-ink-850 border border-white/10 shadow-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 sticky top-0 bg-ink-850/95 backdrop-blur z-10">
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-brand-400" />
            <div>
              <p className="text-sm font-bold text-slate-100">إرسال للطلبة</p>
              <p className="text-[11px] text-slate-500">{title}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition" aria-label="إغلاق">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleDownload}
              disabled={!!busy}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-ink-800 border border-white/10 text-slate-200 text-sm font-bold hover:bg-ink-750 transition disabled:opacity-60"
            >
              {busy === "download" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-brand-400" />}
              تحميل PDF
            </button>
            <button
              onClick={handleShare}
              disabled={!!busy}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 text-white text-sm font-bold hover:opacity-90 transition disabled:opacity-60"
            >
              {busy === "share" ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
              إرسال الملف على واتساب
            </button>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            واتساب لا يسمح بإرفاق الملف تلقائيًا من التطبيق. الزر الأول يحمّل الملف، والثاني يفتح قائمة المشاركة والملف مرفق لتختار الطالب أو المجموعة. ولو تحب تبعت رسالة نصية بس، استخدم قائمة الطلبة تحت.
          </p>

          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-400">الرسالة</label>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={5}
              className="w-full rounded-xl bg-ink-900/70 border border-white/5 focus:border-brand-400/40 focus:ring-2 focus:ring-brand-400/10 px-4 py-3 text-sm text-slate-100 outline-none resize-y"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-[11px] text-slate-400">
                <input type="checkbox" checked={withBody} onChange={(event) => setWithBody(event.target.checked)} className="accent-brand-500" />
                ضم نص {toolLabel || "المحتوى"} كامل في الرسالة
              </label>
              <button onClick={handleCopy} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-400 hover:text-white hover:bg-white/5 transition">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "نُسخت" : "نسخ الرسالة"}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-400">المجموعة</label>
            <select
              value={groupId}
              onChange={(event) => setGroupId(event.target.value)}
              className="w-full cursor-pointer rounded-xl bg-ink-900/70 border border-white/5 focus:border-brand-400/40 px-4 py-2.5 text-sm text-slate-100 outline-none"
            >
              <option value="">كل الطلاب</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-white/5 bg-ink-900/40 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/5 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-brand-400" />
                {loading ? "جارٍ التحميل..." : `${students.length} طالب`}
              </span>
              <span>{withPhone.length} عندهم رقم واتساب</span>
            </div>
            {loading ? (
              <div className="p-4 space-y-2">
                <div className="h-8 rounded-lg shimmer" />
                <div className="h-8 rounded-lg shimmer" />
              </div>
            ) : students.length === 0 ? (
              <p className="p-4 text-[11px] text-slate-500">مفيش طلاب في القائمة. أضف طلاب من صفحة الطلاب أو المجموعات أول.</p>
            ) : (
              <ul className="divide-y divide-white/5 max-h-64 overflow-y-auto">
                {students.map((student) => {
                  const phone = normalizePhone(student.guardian_phone || student.phone);
                  return (
                    <li key={student.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm text-slate-200 truncate">{student.name}</p>
                        <p className="text-[11px] text-slate-500">{phone ? `+${phone}` : "لا يوجد رقم لولي الأمر"}</p>
                      </div>
                      <button
                        onClick={() => handleWhatsApp(student)}
                        disabled={!phone}
                        className={[
                          "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shrink-0",
                          phone ? "bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25" : "bg-white/5 text-slate-600 cursor-not-allowed",
                        ].join(" ")}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        واتساب
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {note && <p className="text-[11px] text-emerald-400">{note}</p>}
          {error && (
            <p className="flex items-start gap-1.5 text-[11px] text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              {error}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
