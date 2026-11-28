import { useState, useEffect, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import DashboardStats from "@/components/DashboardStats";
import QuickActions from "@/components/QuickActions";
import AIStudio from "@/components/AIStudio";
import SearchEngineModal from "@/components/SearchEngineModal";
import StudentsTable from "@/components/StudentsTable";
import AutomationPanel from "@/components/AutomationPanel";
import TeacherTools from "@/components/TeacherTools";
import { Sparkles, ArrowLeft, GraduationCap } from "lucide-react";
import { getLanguage, translations, getTheme } from "@/lib/i18n";
import AuthGate from "@/components/AuthGate";
import { useTeacher } from "@/lib/teacherContext";
import { loadWorkspace } from "@/lib/api";
import TeacherProfilePanel from "@/components/TeacherProfilePanel";
import ContentLibrary from "@/components/ContentLibrary";
import ReportsPanel from "@/components/ReportsPanel";
import GroupsPanel from "@/components/GroupsPanel";
import PaymentsPanel from "@/components/PaymentsPanel";
import QuestionBankPanel from "@/components/QuestionBankPanel";
import GamesPanel from "@/components/GamesPanel";
import PublicGame from "@/components/PublicGame";

// عناوين الأقسام
const titles = {
  dashboard: "لوحة التحكم",
  generator: "الاستوديو الذكي",
  tools: "أدوات المدرس",
  students: "إدارة الطلاب",
  groups: "المجموعات والحضور",
  games: "الألعاب التعليمية",
  payments: "التحصيل والمدفوعات",
  questions: "بنك الأسئلة",
  archive: "أرشيف الدروس",
  automation: "الأتمتة المجدولة",
  reports: "التقارير",
  settings: "الإعدادات",
};

function Workspace() {
  const { profile, logout } = useTeacher();
  const [active, setActive] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // أداة مختارة من بطاقة الوصول السريع
  const [selectedTool, setSelectedTool] = useState("exam");
  const [selectedTeacherTool, setSelectedTeacherTool] = useState(null);
  const [preset, setPreset] = useState(null);
  const [seedTopic, setSeedTopic] = useState("");
  // مفتاح لإجبار الاستوديو على إعادة التهيئة عند تبديل الأداة
  const [studioKey, setStudioKey] = useState(0);
  const [gameSeed, setGameSeed] = useState(null);
  const [language, setLanguage] = useState(getLanguage);
  const [theme, setTheme] = useState(getTheme);
  const [workspace, setWorkspace] = useState({ dashboard: null, students: [], content: [] });
  const [workspaceError, setWorkspaceError] = useState("");
  const pageTitles = translations[language].titles;

  // اختصار لوحة المفاتيح لفتح البحث (Cmd/Ctrl + K)
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    const onLanguageChange = (event) => setLanguage(event.detail);
    const onThemeChange = (event) => setTheme(event.detail);
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = theme;
    window.addEventListener("teacherai-language-change", onLanguageChange);
    window.addEventListener("teacherai-theme-change", onThemeChange);
    return () => {
      window.removeEventListener("teacherai-language-change", onLanguageChange);
      window.removeEventListener("teacherai-theme-change", onThemeChange);
    };
  }, [language, theme]);

  const refreshWorkspace = useCallback(async () => {
    try {
      const next = await loadWorkspace();
      setWorkspace(next);
      setWorkspaceError("");
    } catch (error) {
      setWorkspaceError(error.message || "تعذر تحميل بيانات مساحة العمل");
    }
  }, []);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  // عند اختيار أداة من بطاقات الوصول السريع
  const handlePickTool = (action) => {
    setSelectedTool(action.toolId);
    setPreset(action.preset ? { ...action.preset, toolId: action.toolId } : null);
    setStudioKey((k) => k + 1);
    setActive("generator");
  };

  const handlePickSeedTopic = (topic) => {
    setSeedTopic(topic);
    setActive("generator");
  };

  const handleOpenTeacherTool = (tool) => {
    setSelectedTeacherTool(tool);
    if (["exam", "lesson", "worksheet"].includes(tool.id)) {
      handlePickTool({ toolId: tool.id });
      return;
    }
    if (["students", "reports"].includes(tool.id)) {
      setActive(tool.id);
      return;
    }
    setActive("tools");
  };

  return (
    <div className="flex min-h-screen bg-ink-900 text-slate-100 bg-grid">
      <div className="pointer-events-none fixed inset-0 bg-radial-fade" />

      <Sidebar
        profile={profile}
        active={active}
        onSelect={setActive}
        onLogout={logout}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="relative flex-1 flex flex-col min-w-0">
        <Navbar
          onMenuClick={() => setSidebarOpen(true)}
          onSearchClick={() => setSearchOpen(true)}
          title={pageTitles[active] || pageTitles.dashboard}
          profile={profile}
          onLogout={logout}
        />

        {workspaceError && (
          <div className="px-4 sm:px-6 py-2 text-[11px] text-amber-200 bg-amber-400/10 border-b border-amber-400/20">
            {workspaceError} — قد تكون الجلسة منتهية، أعد تسجيل الدخول.
          </div>
        )}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
            {/* ====== لوحة التحكم ====== */}
            {active === "dashboard" && (
              <>
                <div className="animate-fade-in-up">
                  <div className="flex items-center gap-2 mb-1">
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-bold text-sky-400 uppercase tracking-wider">
                      اليوم
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                    أهلاً {profile?.name || "بك"}
                  </h1>
                </div>

                <DashboardStats remoteStats={workspace.dashboard?.metrics && {
                  students: workspace.dashboard.metrics.students,
                  quizzes: workspace.dashboard.metrics.published,
                  lessons: workspace.dashboard.metrics.content,
                  hours: workspace.dashboard.metrics.teachers,
                }} />

                <QuickActions onPick={handlePickTool} />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <AIStudio
                      key={studioKey}
                      selectedTool={selectedTool}
                      preset={preset}
                      seedTopic={seedTopic}
                      onConsumeSeed={() => setSeedTopic("")}
                      onSaved={refreshWorkspace}
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <AutomationPanel items={workspace.content} onRefresh={refreshWorkspace} />
                  </div>
                </div>

                <StudentsTable data={workspace.students} onRefresh={refreshWorkspace} />

                <div className="flex items-center justify-between pt-2 pb-4 text-[11px] text-slate-600">
                  <span>© 2026 TeacherAI Hub — مُصمَّم للمعلم في مصر والعالم العربي</span>
                  <button className="flex items-center gap-1 hover:text-slate-400 transition">
                    مركز المساعدة
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                </div>
              </>
            )}

            {/* ====== الاستوديو الذكي ====== */}
            {active === "generator" && (
              <div className="space-y-6 animate-fade-in-up">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <GraduationCap className="w-4 h-4 text-sky-400" />
                    <span className="text-xs font-bold text-sky-400 uppercase tracking-wider">
                      الاستوديو التعليمي
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                    الاستوديو الذكي
                  </h1>
                </div>
                <QuickActions onPick={handlePickTool} />
                <AIStudio
                  key={studioKey}
                  selectedTool={selectedTool}
                  preset={preset}
                  seedTopic={seedTopic}
                  onConsumeSeed={() => setSeedTopic("")}
                  onSaved={refreshWorkspace}
                  onMakeGame={(payload) => {
                    setGameSeed(payload);
                    setActive("games");
                  }}
                />
              </div>
            )}

            {/* ====== مركز أدوات المدرس ====== */}
            {active === "tools" && (
              <div className="animate-fade-in-up">
                <TeacherTools onOpen={handleOpenTeacherTool} activeTool={selectedTeacherTool} language={language} />
              </div>
            )}

            {/* ====== الطلاب ====== */}
            {active === "students" && (
              <div className="space-y-6 animate-fade-in-up">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                    الطلاب
                  </h1>
                </div>
                <DashboardStats remoteStats={workspace.dashboard?.metrics && {
                  students: workspace.dashboard.metrics.students,
                  quizzes: workspace.dashboard.metrics.published,
                  lessons: workspace.dashboard.metrics.content,
                  hours: workspace.dashboard.metrics.teachers,
                }} />
                <StudentsTable data={workspace.students} onRefresh={refreshWorkspace} />
              </div>
            )}


            {/* ====== المجموعات والحضور ====== */}
            {active === "groups" && (
              <div className="space-y-6 animate-fade-in-up">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">المجموعات والحضور</h1>
                </div>
                <GroupsPanel students={workspace.students} teacherName={profile?.name || ""} />
              </div>
            )}

            {/* ====== التحصيل والمدفوعات ====== */}
            {active === "payments" && (
              <div className="space-y-6 animate-fade-in-up">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">التحصيل والمدفوعات</h1>
                </div>
                <PaymentsPanel students={workspace.students} teacherName={profile?.name || ""} />
              </div>
            )}

            {/* ====== بنك الأسئلة ====== */}
            {active === "questions" && (
              <div className="space-y-6 animate-fade-in-up">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">بنك الأسئلة</h1>
                </div>
                <QuestionBankPanel teacherName={profile?.name || ""} />
              </div>
            )}

            {/* ====== الأرشيف ====== */}
            {active === "archive" && (
              <div className="space-y-6 animate-fade-in-up">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                    المحفوظات
                  </h1>
                </div>
                <ContentLibrary items={workspace.content} onRefresh={refreshWorkspace} />
              </div>
            )}

            {/* ====== الأتمتة ====== */}
            {active === "automation" && (
              <div className="space-y-6 animate-fade-in-up max-w-3xl">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                    الأتمتة
                  </h1>
                </div>
                <AutomationPanel items={workspace.content} onRefresh={refreshWorkspace} />
              </div>
            )}

            {/* ====== أقسام قيد الإنشاء ====== */}
            {active === "settings" && (
              <div className="space-y-6 animate-fade-in-up">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">بروفايل المعلم</h1>
                </div>
                <TeacherProfilePanel />
              </div>
            )}

            {active === "games" && (
              <div className="animate-fade-in-up">
                <GamesPanel seed={gameSeed} onConsumeSeed={() => setGameSeed(null)} />
              </div>
            )}

            {active === "reports" && (
              <div className="space-y-6 animate-fade-in-up">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white tracking-tight">
                    التقارير
                  </h1>
                </div>
                <ReportsPanel students={workspace.students} content={workspace.content} dashboard={workspace.dashboard} />
              </div>
            )}
          </div>
        </main>
      </div>

      <SearchEngineModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} items={workspace.content} onSelect={() => setActive("archive")} />
    </div>
  );
}

export default function App() {
  // رابط لعبة الطالب: https://daftar-ai.pages.dev/?play=CODE — يشتغل بدون تسجيل دخول
  const playCode = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("play") : null;
  if (playCode) return <PublicGame code={playCode} />;
  return <AuthGate><Workspace /></AuthGate>;
}
