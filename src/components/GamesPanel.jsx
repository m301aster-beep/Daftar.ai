import { useEffect, useMemo, useState } from "react";
import { Gamepad2, Plus, Loader2, Trash2, Copy, Check, Play, Link2, MessageCircle, X, Trophy, HelpCircle, Layers, Sparkles } from "lucide-react";
import { listGames, createGame, deleteGame, generateGame, listContent } from "@/lib/api";
import GamePlayer from "@/components/GamePlayer";

// ألعاب تعليمية: حوّل أي درس أو اختبار إلى لعبة صفية، أو العبها من موبايل الطالب بالكود.

const kinds = [
  { id: "teams", label: "مسابقة الفرق", icon: Trophy, hint: "أسئلة اختيار من متعدد ودور لكل فريق مع لوحة نقاط" },
  { id: "truefalse", label: "صح أم غلط", icon: HelpCircle, hint: "عبارات سريعة على الدرس، نقاط وسلسلة إجابات" },
  { id: "memory", label: "ذاكرة المصطلحات", icon: Layers, hint: "طابق المصطلح بمعناه، أقل محاولات أفضل" },
];

const kindLabel = (id) => kinds.find((kind) => kind.id === id)?.label || "لعبة";

const asList = (response) => (Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : []);

function contentSummary(item) {
  try {
    const parsed = JSON.parse(item.body || "{}");
    const meta = parsed.meta || {};
    const parts = [];
    if (parsed.sections) {
      parts.push(`النواتج: ${(parsed.sections.objectives || []).join(" | ")}`);
      parts.push(`خطوات العرض: ${(parsed.sections.presentation || []).join(" | ")}`);
      if (parsed.sections.hook) parts.push(`التهيئة: ${parsed.sections.hook}`);
    }
    (parsed.mcqs || []).forEach((question) => parts.push(`س: ${question.stem || question.question} — الإجابة: ${(question.options || [])[question.correctIndex] || question.modelAnswer || ""}`));
    (parsed.essays || []).forEach((question) => parts.push(`س مقالي: ${question.stem || question.question}`));
    return { parsed, meta, context: parts.join("\n").slice(0, 4000) };
  } catch {
    return { parsed: null, meta: {}, context: "" };
  }
}

function normalizePayload(kind, data) {
  const questions = (data.questions || []).filter((question) => question && question.stem && Array.isArray(question.options) && question.options.length >= 2);
  const statements = (data.statements || []).filter((statement) => statement && statement.text && typeof statement.answer === "boolean");
  const pairs = (data.pairs || []).filter((pair) => pair && pair.term && pair.match);
  if (kind === "teams") return { questions };
  if (kind === "truefalse") return { statements };
  return { pairs };
}

export default function GamesPanel({ seed, onConsumeSeed }) {
  const [games, setGames] = useState([]);
  const [content, setContent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [wizard, setWizard] = useState(null);
  const [busy, setBusy] = useState("");
  const [playing, setPlaying] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const response = await listGames();
      setGames(asList(response));
      setError("");
    } catch (err) {
      setError(err?.message || "تعذر تحميل الألعاب");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    listContent()
      .then((response) => setContent(asList(response)))
      .catch(() => setContent([]));
  }, []);

  // تحويل درس من الاستوديو إلى لعبة
  useEffect(() => {
    if (!seed) return;
    setWizard({
      kind: seed.kind || "teams",
      source: "topic",
      subject: seed.subject || "اللغة العربية",
      grade: seed.grade || "الصف الثالث الإعدادي",
      topic: seed.topic || seed.title || "",
      context: seed.context || "",
      contentId: "",
    });
    onConsumeSeed?.();
  }, [seed, onConsumeSeed]);

  const openWizard = () => {
    setNotice("");
    setWizard({ kind: "teams", source: content.length ? "saved" : "topic", subject: "اللغة العربية", grade: "الصف الثالث الإعدادي", topic: "", context: "", contentId: content[0]?.id || "" });
  };

  const shareLink = (game) => `${window.location.origin}/?play=${game.code}`;

  const handleCreate = async () => {
    if (!wizard || busy) return;
    setBusy("create");
    setError("");
    try {
      const chosenContent = content.find((item) => item.id === wizard.contentId);
      const summary = chosenContent ? contentSummary(chosenContent) : { parsed: null, meta: {}, context: wizard.context };
      const subject = chosenContent ? summary.meta.subject || wizard.subject : wizard.subject;
      const grade = chosenContent ? summary.meta.grade || wizard.grade : wizard.grade;
      const topic = chosenContent ? summary.meta.topic || summary.meta.title || chosenContent.title : wizard.topic;
      if (!String(topic || "").trim()) throw new Error("اكتب عنوان الدرس أو اختار درسًا محفوظًا");

      let payload = null;
      // اختبار محفوظ + مسابقة فرق: نبني اللعبة من أسئلته مباشرة من غير توليد
      if (wizard.kind === "teams" && summary.parsed?.mcqs?.length >= 4) {
        payload = {
          questions: summary.parsed.mcqs.slice(0, 12).map((question) => ({
            stem: question.stem || question.question,
            options: question.options || [],
            correctIndex: Number.isInteger(question.correctIndex) ? question.correctIndex : 0,
            explain: question.modelAnswer || "",
          })),
        };
      } else {
        const generated = await generateGame({ subject, grade, topic, gameKind: wizard.kind, context: summary.context });
        if (!generated?.data) throw new Error(generated?.reason || "تعذر توليد اللعبة، جرّب تاني");
        payload = normalizePayload(wizard.kind, generated.data);
        if (!Object.values(payload)[0]?.length) throw new Error("المحتوى المولَّد مش مكتمل، جرّب تاني");
      }

      const created = await createGame({
        title: `${kindLabel(wizard.kind)} — ${topic}`.slice(0, 180),
        kind: wizard.kind,
        subject,
        grade,
        topic,
        source_kind: chosenContent ? chosenContent.kind || "content" : "topic",
        payload,
      });
      setWizard(null);
      setNotice("اللعبة جاهزة ✅");
      await load();
      if (created?.data) setPlaying(created.data);
    } catch (err) {
      setError(err?.message || "تعذر إنشاء اللعبة");
    } finally {
      setBusy("");
    }
  };

  const handleDelete = async (game) => {
    if (!window.confirm(`حذف لعبة «${game.title}»؟ كود اللعب هيبطّل شغال.`)) return;
    try {
      await deleteGame(game.id);
      setGames((current) => current.filter((item) => item.id !== game.id));
    } catch (err) {
      setError(err?.message || "تعذر حذف اللعبة");
    }
  };

  const copyLink = async (game) => {
    try {
      await navigator.clipboard.writeText(shareLink(game));
      setCopiedCode(game.code);
      setTimeout(() => setCopiedCode(""), 1800);
    } catch {
      setError("المتصفح منع النسخ — انسخ الكود يدويًا.");
    }
  };

  const whatsapp = (game) => {
    const text = `السلام عليكم 👋\nلعبة تعليمية: ${game.title}\nافتح الرابط والعب من موبايلك:\n${shareLink(game)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const stats = useMemo(
    () => ({ total: games.length, plays: games.reduce((sum, game) => sum + (Number(game.plays) || 0), 0) }),
    [games],
  );

  if (playing) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-ink-850/60 px-4 py-3">
          <p className="text-xs text-slate-400">
            كود اللعب <b className="text-brand-300">{playing.code}</b> — الطالب يفتحه من موبايله على {window.location.host}
          </p>
          <div className="flex gap-2">
            <button onClick={() => copyLink(playing)} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-white/5">
              {copiedCode === playing.code ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Link2 className="h-3.5 w-3.5" />}
              نسخ رابط الطلبة
            </button>
            <button onClick={() => whatsapp(playing)} className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25">
              <MessageCircle className="h-3.5 w-3.5" />
              واتساب
            </button>
            <button onClick={() => setPlaying(null)} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-white/5">
              <X className="h-3.5 w-3.5" />
              خروج
            </button>
          </div>
        </div>
        <GamePlayer game={playing} onExit={() => setPlaying(null)} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white sm:text-3xl">الألعاب التعليمية</h1>
          <p className="mt-1 text-xs text-slate-400">
            {stats.total} لعبة · {stats.plays} مرة لعب — حوّل أي درس أو اختبار إلى لعبة، والطلبة يلعبوا بكود من موبايلاتهم.
          </p>
        </div>
        <button onClick={openWizard} className="flex items-center gap-2 rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 px-4 py-2.5 text-sm font-bold text-white hover:opacity-90">
          <Plus className="h-4 w-4" />
          لعبة جديدة
        </button>
      </div>

      {notice && <p className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-[11px] text-emerald-300">{notice}</p>}
      {error && <p className="rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-[11px] text-amber-200">{error}</p>}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-28 rounded-2xl shimmer" />
          <div className="h-28 rounded-2xl shimmer" />
          <div className="h-28 rounded-2xl shimmer" />
        </div>
      ) : games.length === 0 ? (
        <div className="rounded-2xl border border-white/5 bg-ink-900/50 p-8 text-center">
          <Gamepad2 className="mx-auto h-10 w-10 text-brand-400" />
          <p className="mt-3 text-sm font-bold text-white">مفيش ألعاب لسه</p>
          <p className="mt-1 text-xs text-slate-400">اختار درس محفوظ أو اكتب موضوع، والمنصة تحوّله لعبة جاهزة للفصل.</p>
          <button onClick={openWizard} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/5">
            <Sparkles className="h-4 w-4 text-brand-400" />
            أنشئ أول لعبة
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <article key={game.id} className="flex flex-col rounded-2xl border border-white/5 bg-ink-900/60 p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-lg bg-brand-500/15 px-2 py-1 text-[10px] font-bold text-brand-300">{kindLabel(game.kind)}</span>
                <span className="rounded-lg bg-white/5 px-2 py-1 font-mono text-[10px] text-slate-300">{game.code}</span>
              </div>
              <h3 className="mt-2 line-clamp-2 text-sm font-bold text-white">{game.title}</h3>
              <p className="mt-1 text-[11px] text-slate-500">{[game.subject, game.grade].filter(Boolean).join(" · ") || "—"} · {game.plays || 0} مرة لعب</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button onClick={() => setPlaying(game)} className="flex items-center gap-1.5 rounded-lg bg-gradient-to-l from-brand-600 to-brand-500 px-3 py-1.5 text-[11px] font-bold text-white">
                  <Play className="h-3.5 w-3.5" />
                  العب
                </button>
                <button onClick={() => copyLink(game)} className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-white/5">
                  {copiedCode === game.code ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode === game.code ? "نُسخ" : "رابط"}
                </button>
                <button onClick={() => whatsapp(game)} className="flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25">
                  <MessageCircle className="h-3.5 w-3.5" />
                  واتساب
                </button>
                <button onClick={() => handleDelete(game)} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/10">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {wizard && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={() => !busy && setWizard(null)}>
          <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-white/10 bg-ink-850 p-5 sm:max-w-lg sm:rounded-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Gamepad2 className="h-4 w-4 text-brand-400" />
                لعبة جديدة
              </h2>
              <button onClick={() => setWizard(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/5">
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-[11px] font-bold text-slate-400">نوع اللعبة</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {kinds.map(({ id, label, icon: Icon, hint }) => (
                <button
                  key={id}
                  onClick={() => setWizard((current) => ({ ...current, kind: id }))}
                  className={[
                    "rounded-xl border p-3 text-right transition",
                    wizard.kind === id ? "border-brand-400/60 bg-brand-500/15" : "border-white/10 bg-ink-900/60 hover:bg-ink-800",
                  ].join(" ")}
                >
                  <Icon className={`h-4 w-4 ${wizard.kind === id ? "text-brand-300" : "text-slate-400"}`} />
                  <p className="mt-1.5 text-xs font-bold text-white">{label}</p>
                  <p className="mt-1 text-[10px] leading-4 text-slate-400">{hint}</p>
                </button>
              ))}
            </div>

            <p className="mt-4 text-[11px] font-bold text-slate-400">المصدر</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                onClick={() => setWizard((current) => ({ ...current, source: "saved" }))}
                disabled={content.length === 0}
                className={[
                  "rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-40",
                  wizard.source === "saved" ? "border-brand-400/60 bg-brand-500/15 text-white" : "border-white/10 text-slate-300",
                ].join(" ")}
              >
                درس / اختبار محفوظ
              </button>
              <button
                onClick={() => setWizard((current) => ({ ...current, source: "topic" }))}
                className={[
                  "rounded-xl border px-3 py-2 text-xs font-bold transition",
                  wizard.source === "topic" ? "border-brand-400/60 bg-brand-500/15 text-white" : "border-white/10 text-slate-300",
                ].join(" ")}
              >
                موضوع جديد
              </button>
            </div>

            {wizard.source === "saved" ? (
              <select
                value={wizard.contentId}
                onChange={(event) => setWizard((current) => ({ ...current, contentId: event.target.value }))}
                className="mt-3 w-full rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-white outline-none focus:border-brand-400/60"
              >
                {content.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} — {item.kind}
                  </option>
                ))}
              </select>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <input
                  value={wizard.subject}
                  onChange={(event) => setWizard((current) => ({ ...current, subject: event.target.value }))}
                  placeholder="المادة"
                  className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-white outline-none focus:border-brand-400/60"
                />
                <input
                  value={wizard.grade}
                  onChange={(event) => setWizard((current) => ({ ...current, grade: event.target.value }))}
                  placeholder="الصف"
                  className="rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-white outline-none focus:border-brand-400/60"
                />
                <input
                  value={wizard.topic}
                  onChange={(event) => setWizard((current) => ({ ...current, topic: event.target.value }))}
                  placeholder="عنوان الدرس / الموضوع"
                  className="sm:col-span-2 rounded-xl border border-white/10 bg-ink-900 px-3 py-2.5 text-sm text-white outline-none focus:border-brand-400/60"
                />
              </div>
            )}

            <button
              onClick={handleCreate}
              disabled={!!busy}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
            >
              {busy === "create" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {busy === "create" ? "جارٍ تجهيز اللعبة..." : "أنشئ اللعبة"}
            </button>
            <p className="mt-2 text-[10px] leading-5 text-slate-500">
              المسابقة من اختبار محفوظ بتتبني من أسئلته مباشرة. باقي الأنواع بتتولّد من محتوى الدرس.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
