import { useMemo } from "react";
import { BarChart3, Users, FileText, Send, CalendarClock, Activity } from "lucide-react";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
};

const actionLabels = {
  create: "أضاف",
  update: "حدّث",
  archive: "أرشف",
  publish: "نشر",
  delete: "حذف",
};
const entityLabels = { student: "طالب", content: "محتوى", media: "صورة", setting: "إعداد", teacher: "حساب" };

/**
 * التقارير — أرقام حقيقية محسوبة من بيانات مساحة المعلم:
 * الطلاب حسب الصف، المحتوى حسب النوع والحالة، وسجل النشاط.
 */
export default function ReportsPanel({ students = [], content = [], dashboard = null }) {
  const metrics = dashboard?.metrics || {};

  const byGrade = useMemo(() => {
    const map = new Map();
    students.filter((student) => student.status !== "archived").forEach((student) => {
      const key = (student.grade || "غير محدد").trim() || "غير محدد";
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [students]);

  const byKind = useMemo(() => {
    const map = new Map();
    content.forEach((item) => map.set(item.kind, (map.get(item.kind) || 0) + 1));
    return Array.from(map.entries());
  }, [content]);

  const statusCounts = useMemo(() => {
    const base = { draft: 0, published: 0, scheduled: 0, archived: 0 };
    content.forEach((item) => {
      if (item.status in base) base[item.status] += 1;
    });
    return base;
  }, [content]);

  const maxGrade = Math.max(1, ...byGrade.map(([, count]) => count));
  const recent = dashboard?.recentActivity || [];

  const cards = [
    { label: "طلاب نشطون", value: metrics.students ?? students.filter((student) => student.status === "active").length, Icon: Users, accent: "text-sky-400" },
    { label: "عناصر محتوى", value: metrics.content ?? content.length, Icon: FileText, accent: "text-iris-400" },
    { label: "منشور", value: metrics.published ?? statusCounts.published, Icon: Send, accent: "text-emerald-400" },
    { label: "مجدول", value: statusCounts.scheduled, Icon: CalendarClock, accent: "text-amber-400" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(({ label, value, Icon, accent }) => (
          <div key={label} className="rounded-2xl bg-ink-800/50 border border-white/5 p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400">{label}</span>
              <Icon className={`w-4 h-4 ${accent}`} />
            </div>
            <p className="mt-3 text-2xl font-display font-extrabold text-white tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-ink-800/50 border border-white/5 p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold text-white">الطلاب حسب الصف</h3>
          </div>
          {byGrade.length ? (
            <div className="space-y-3">
              {byGrade.map(([grade, count]) => (
                <div key={grade}>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                    <span>{grade}</span>
                    <span className="tabular-nums text-slate-300">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-ink-700 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-l from-sky-400 to-iris-500" style={{ width: `${Math.round((count / maxGrade) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">لا يوجد طلاب مسجلون بعد.</p>
          )}
        </section>

        <section className="rounded-2xl bg-ink-800/50 border border-white/5 p-5">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-4 h-4 text-iris-400" />
            <h3 className="text-sm font-bold text-white">المحتوى حسب النوع والحالة</h3>
          </div>
          {byKind.length ? (
            <div className="space-y-2">
              {byKind.map(([kind, count]) => (
                <div key={kind} className="flex items-center justify-between text-xs text-slate-300 py-1.5 border-b border-white/5 last:border-0">
                  <span>{kind}</span>
                  <span className="tabular-nums">{count}</span>
                </div>
              ))}
              <div className="pt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-lg bg-ink-900/60 py-2"><p className="text-slate-500">مسودات</p><p className="text-slate-200 font-bold tabular-nums">{statusCounts.draft}</p></div>
                <div className="rounded-lg bg-ink-900/60 py-2"><p className="text-slate-500">منشور</p><p className="text-emerald-300 font-bold tabular-nums">{statusCounts.published}</p></div>
                <div className="rounded-lg bg-ink-900/60 py-2"><p className="text-slate-500">مؤرشف</p><p className="text-amber-300 font-bold tabular-nums">{statusCounts.archived}</p></div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">لا يوجد محتوى محفوظ بعد.</p>
          )}
        </section>
      </div>

      <section className="rounded-2xl bg-ink-800/50 border border-white/5 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">آخر النشاطات</h3>
        </div>
        {recent.length ? (
          <ul className="space-y-2">
            {recent.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-3 text-xs text-slate-300 py-1.5 border-b border-white/5 last:border-0">
                <span>
                  {actionLabels[entry.action] || entry.action} {entityLabels[entry.entity] || entry.entity}
                  {entry.entity_id ? <span className="text-slate-500"> · {String(entry.entity_id).slice(0, 18)}</span> : null}
                </span>
                <span className="text-slate-500 whitespace-nowrap">{formatDate(entry.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">لا يوجد نشاط مسجل بعد.</p>
        )}
      </section>
    </div>
  );
}
