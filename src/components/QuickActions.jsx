import { ArrowLeft, FileText, BookOpen, ClipboardList, ClipboardCheck } from "lucide-react";
import { quickActions } from "@/data/mockData";

// أيقونات مرسومة بدل صور: أوضح على كل الشاشات ومفيش صور ناقصة
const iconMap = {
  exam: FileText,
  lesson: BookOpen,
  worksheet: ClipboardList,
  homework: ClipboardCheck,
};

const accents = {
  exam: { tile: "from-teal-400 to-teal-600", ring: "group-hover:border-teal-300/60", glow: "bg-teal-400/15" },
  lesson: { tile: "from-amber-300 to-amber-500", ring: "group-hover:border-amber-300/60", glow: "bg-amber-400/15" },
  worksheet: { tile: "from-emerald-400 to-emerald-600", ring: "group-hover:border-emerald-300/60", glow: "bg-emerald-400/15" },
  homework: { tile: "from-sky-400 to-cyan-600", ring: "group-hover:border-sky-300/60", glow: "bg-sky-400/15" },
};

/** بطاقات الوصول السريع للأدوات التعليمية الثلاث + الواجب المنزلي */
export default function QuickActions({ onPick }) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-white">وصول سريع للأدوات</h3>
        <button className="flex items-center gap-1 text-[11px] font-medium text-sky-400 transition hover:text-sky-300">
          كل الأدوات
          <ArrowLeft className="h-3 w-3" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {quickActions.map((action, i) => {
          const Icon = iconMap[action.id] || FileText;
          const accent = accents[action.id] || accents.exam;
          return (
            <button
              key={action.id}
              onClick={() => onPick(action)}
              className={`group relative flex min-h-[132px] flex-col items-start justify-between overflow-hidden rounded-2xl border border-white/5 bg-ink-800/60 p-4 text-right transition-all duration-300 hover:-translate-y-0.5 ${accent.ring} animate-fade-in-up`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className={`absolute -left-6 -top-6 h-20 w-20 rounded-full blur-2xl opacity-0 transition-opacity duration-500 group-hover:opacity-100 ${accent.glow}`} />
              <span className={`relative grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${accent.tile} text-white shadow-lg shadow-black/10`}>
                <Icon className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <span className="relative mt-3 block text-sm font-extrabold text-white">{action.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
