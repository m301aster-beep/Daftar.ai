import { useState } from "react";
import {
  Sparkles,
  FileText,
  BookOpen,
  ClipboardList,
  FolderPlus,
  Users,
  Wallet,
  Send,
  Download,
  ArrowLeft,
  Check,
  ChevronDown,
  Smartphone,
} from "lucide-react";

// الصفحة التعريفية العامة (تظهر لغير المسجّلين، وهي نفس المحتوى الموجود في HTML
// داخل index.html حتى تقرأه محركات البحث قبل تشغيل جافاسكريبت).
const features = [
  { icon: FileText, title: "مولّد الاختبارات", text: "اختبار كامل بدرجات وجدول ونموذج إجابة في ثوانٍ، وفق مواصفات الورقة المصرية." },
  { icon: BookOpen, title: "تحضير الدروس", text: "نواتج تعلم، تهيئة، خطوات عرض، استراتيجية، أنشطة إثرائية وتقويم — جاهز للطباعة." },
  { icon: ClipboardList, title: "أوراق العمل والواجبات", text: "تدريبات حصصية وواجب منزلي بنفس مستوى الصف والمنهج." },
  { icon: FolderPlus, title: "بنك الأسئلة", text: "كل سؤال تولّده يتحفظ عندك، وتبني منه أي ورقة امتحان بعدين." },
  { icon: Users, title: "المجموعات والحضور", text: "مجموعات وسناتر، تسجيل حضور وغياب بضغطة، ورسالة واتساب لولي الأمر." },
  { icon: Wallet, title: "التحصيل والمدفوعات", text: "باقات وشهريات ومتأخرات، وإيصال لكل طالب، ومتابعة مين دفع ومين لسه." },
  { icon: Send, title: "إرسال للطلبة", text: "نزّل الدرس أو الاختبار PDF وابعته على واتساب، أو رسالة جاهزة لكل طالب." },
  { icon: Sparkles, title: "محرك ذكاء اصطناعي", text: "توليد فعلي بالمحتوى العربي، مش قوالب ثابتة، وبيتعامل مع كل المواد والصفوف." },
];

const steps = [
  { title: "سجّل بحساب Google", text: "مساحة باسمك وصورتك في ثانية، من غير كروت ولا اشتراك." },
  { title: "اختار المادة والصف", text: "اكتب عنوان الدرس، والمنصة تولّد الاختبار أو التحضير كامل." },
  { title: "نزّل وابعت", text: "PDF جاهز للطباعة أو للواتساب، وكل حاجة محفوظة في المحفوظات." },
];

const faqs = [
  {
    q: "دفتر AI بيدعم أنهي صفوف ومواد؟",
    a: "كل صفوف المرحلة الابتدائية والإعدادية والثانوية، والمواد الأساسية: عربي، إنجليزي، رياضيات، علوم، دراسات، فيزياء، كيمياء، أحياء، ولغات تانية.",
  },
  {
    q: "المحتوى بيتحفظ فين؟",
    a: "كل درس واختبار وطالب ودفعة بتتحفظ في مساحة المعلم على قاعدة بيانات Neon خاصة بالحساب، وتقدر ترجع لها في أي وقت من المحفوظات.",
  },
  {
    q: "ينفع أستخدمه من الموبايل؟",
    a: "أيوه، المنصة شغالة من متصفح الموبايل، وفيه تطبيق أندرويد بتقدر تنزّله وتشتغل منه مباشرة.",
  },
];

export default function LandingPage({ onLogin }) {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-ink-950 text-slate-100" dir="rtl">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-ink-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-lg font-black text-white">د</span>
            <div className="leading-tight">
              <p className="text-sm font-extrabold">دفتر AI</p>
              <p className="text-[10px] font-bold tracking-[.2em] text-brand-300">DAFTAR AI</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="https://github.com/m301aster-beep/Daftar.ai/releases/latest"
              className="hidden items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/5 sm:flex"
            >
              <Smartphone className="h-4 w-4" />
              تطبيق أندرويد
            </a>
            <button onClick={onLogin} className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 px-4 py-2 text-xs font-bold text-white hover:opacity-90">
              ادخل بحسابك
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden px-5 pb-16 pt-14">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.16),transparent_60%)]" />
          <div className="relative mx-auto max-w-4xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand-400/25 bg-brand-400/10 px-3 py-1 text-[11px] font-bold text-brand-300">
              <Sparkles className="h-3.5 w-3.5" />
              منصة المعلم المصري — مدعومة بالذكاء الاصطناعي
            </p>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight sm:text-5xl">
              دفتر AI: كل شغل المعلم في مكان واحد
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-8 text-slate-300 sm:text-base">
              ولّد اختبارات وأوراق عمل وتحضير دروس وفق المنهج المصري، سجّل الحضور، تابع التحصيل والمتأخرات، وابعت الدرس والاختبار للطلبة على واتساب — من الموبايل أو الكمبيوتر.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button onClick={onLogin} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 px-6 py-3.5 text-sm font-bold text-white hover:opacity-90 sm:w-auto">
                ابدأ مجانًا بحساب Google
                <ArrowLeft className="h-4 w-4" />
              </button>
              <a
                href="https://github.com/m301aster-beep/Daftar.ai/releases/latest"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-6 py-3.5 text-sm font-bold text-slate-200 hover:bg-white/5 sm:w-auto"
              >
                <Download className="h-4 w-4" />
                نزّل تطبيق أندرويد
              </a>
            </div>
            <p className="mt-4 text-[11px] text-slate-500">من غير كروت دفع · بياناتك في مساحتك · شغال على الموبايل</p>
          </div>
        </section>

        <section id="features" className="px-5 py-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-2xl font-extrabold sm:text-3xl">إيه اللي بتعمله المنصة؟</h2>
            <p className="mx-auto mt-3 max-w-xl text-center text-sm text-slate-400">أدوات المعلم اليومية، كلها متوصلة ببعضها: تولّد المحتوى، تحفظه في بنك الأسئلة، وتبعته للطلبة.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {features.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-2xl border border-white/5 bg-ink-900/60 p-4">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500/15 text-brand-300">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-3 text-sm font-bold">{title}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-slate-400">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-12">
          <div className="mx-auto max-w-4xl rounded-3xl border border-white/5 bg-ink-900/50 p-6 sm:p-10">
            <h2 className="text-center text-2xl font-extrabold sm:text-3xl">بيشتغل إزاي؟</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-3">
              {steps.map((step, index) => (
                <div key={step.title} className="text-center">
                  <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-base font-black text-white">{index + 1}</span>
                  <h3 className="mt-3 text-sm font-bold">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-slate-400">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-12">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-2xl font-extrabold sm:text-3xl">أسئلة متكررة</h2>
            <div className="mt-7 space-y-2">
              {faqs.map((faq, index) => (
                <div key={faq.q} className="rounded-2xl border border-white/5 bg-ink-900/60">
                  <button onClick={() => setOpenFaq(openFaq === index ? -1 : index)} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-right">
                    <span className="text-sm font-bold">{faq.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition ${openFaq === index ? "rotate-180" : ""}`} />
                  </button>
                  {openFaq === index && <p className="px-4 pb-4 text-xs leading-7 text-slate-400">{faq.a}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-14">
          <div className="mx-auto max-w-3xl rounded-3xl border border-brand-400/20 bg-gradient-to-l from-brand-600/20 to-ink-900/40 p-8 text-center">
            <h2 className="text-2xl font-extrabold">ابدأ تحضير أول درس النهاردة</h2>
            <p className="mt-3 text-sm text-slate-300">سجّل بحساب Google، وولّد أول اختبار في دقيقة.</p>
            <button onClick={onLogin} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-ink-900 hover:bg-slate-100">
              ادخل على المنصة
              <ArrowLeft className="h-4 w-4" />
            </button>
            <ul className="mx-auto mt-6 grid max-w-md gap-2 text-right text-[11px] text-slate-400">
              {["بدون كارت دفع", "بياناتك في مساحتك", "تطبيق أندرويد متاح"].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-brand-300" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-center text-[11px] text-slate-500 sm:flex-row sm:text-right">
          <p>© 2026 دفتر AI — منصة المعلم الذكية. صُنعت للمعلم في مصر والعالم العربي.</p>
          <div className="flex items-center gap-4">
            <a href="https://github.com/m301aster-beep/Daftar.ai/releases/latest" className="hover:text-slate-300">تطبيق أندرويد</a>
            <a href="https://wa.me/201091288031" className="hover:text-slate-300">تواصل على واتساب</a>
            <button onClick={onLogin} className="hover:text-slate-300">تسجيل الدخول</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
