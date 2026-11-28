import { useEffect, useMemo, useState } from "react";
import { X, Trophy, RotateCcw, Check, ArrowLeft, Timer, Sparkles } from "lucide-react";

// مشغّل الألعاب التعليمية: مسابقة فرق، صح/غلط، وذاكرة المصطلحات.
// يشتغل في الفصل على الشاشة (وضع المعلم) أو على موبايل الطالب بالكود.

const shuffle = (list) => {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
};

const letters = ["أ", "ب", "ج", "د"];

export default function GamePlayer({ game, onExit, mode = "class" }) {
  const kind = game?.kind || "teams";
  const payload = game?.payload || {};
  const title = game?.title || payload?.meta?.title || "لعبة تعليمية";

  const questions = useMemo(() => (payload.questions || []).filter((q) => q && q.stem), [payload]);
  const statements = useMemo(() => (payload.statements || []).filter((s) => s && s.text), [payload]);
  const pairs = useMemo(() => (payload.pairs || []).filter((p) => p && p.term && p.match), [payload]);

  const [phase, setPhase] = useState(kind === "teams" ? "setup" : "play");
  const [teams, setTeams] = useState([
    { name: "فريق أ", score: 0 },
    { name: "فريق ب", score: 0 },
  ]);
  const [turn, setTurn] = useState(0);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);

  // مؤقّت تصاعدي بسيط للعبة الذاكرة وللمسابقة
  useEffect(() => {
    if (phase !== "play") return undefined;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const restart = () => {
    setPhase(kind === "teams" ? "setup" : "play");
    setTeams([
      { name: "فريق أ", score: 0 },
      { name: "فريق ب", score: 0 },
    ]);
    setTurn(0);
    setIndex(0);
    setSelected(null);
    setScore(0);
    setStreak(0);
    setBest(0);
    setSeconds(0);
    setMatched([]);
    setFlipped([]);
    setMoves(0);
  };

  /* ============ مسابقة الفرق ============ */
  const answerTeams = (optionIndex) => {
    if (selected !== null) return;
    setSelected(optionIndex);
    const question = questions[index];
    if (optionIndex === question.correctIndex) {
      setTeams((current) => current.map((team, teamIndex) => (teamIndex === turn ? { ...team, score: team.score + (Number(question.points) || 10) } : team)));
    }
  };

  const nextTeamsQuestion = () => {
    setSelected(null);
    setTurn((current) => (teams.length ? (current + 1) % teams.length : 0));
    if (index + 1 >= questions.length) setPhase("done");
    else setIndex(index + 1);
  };

  /* ============ صح أم غلط ============ */
  const answerTrueFalse = (value) => {
    if (selected !== null) return;
    setSelected(value);
    const statement = statements[index];
    const correct = value === statement.answer;
    if (correct) {
      const nextStreak = streak + 1;
      setScore((current) => current + 10);
      setStreak(nextStreak);
      setBest((old) => Math.max(old, nextStreak));
    } else {
      setStreak(0);
    }
  };

  const nextStatement = () => {
    setSelected(null);
    if (index + 1 >= statements.length) setPhase("done");
    else setIndex(index + 1);
  };

  /* ============ ذاكرة المصطلحات ============ */
  const cards = useMemo(
    () =>
      shuffle(
        pairs.flatMap((pair, pairIndex) => [
          { key: `${pairIndex}-term`, pair: pairIndex, text: pair.term, side: "term" },
          { key: `${pairIndex}-match`, pair: pairIndex, text: pair.match, side: "match" },
        ]),
      ),
    [pairs],
  );
  const flipCard = (card) => {
    if (flipped.length === 2 || flipped.includes(card.key) || matched.includes(card.pair)) return;
    const next = [...flipped, card.key];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((value) => value + 1);
      const [firstKey, secondKey] = next;
      const first = cards.find((item) => item.key === firstKey);
      const second = cards.find((item) => item.key === secondKey);
      if (first && second && first.pair === second.pair) {
        setMatched((current) => [...current, first.pair]);
        setFlipped([]);
        if (matched.length + 1 === pairs.length) setTimeout(() => setPhase("done"), 400);
      } else {
        setTimeout(() => setFlipped([]), 850);
      }
    }
  };

  /* ============ واجهات ============ */
  const header = (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-extrabold text-white">{title}</p>
        <p className="text-[11px] text-slate-400">
          {[game?.subject, game?.grade].filter(Boolean).join(" — ") || (mode === "class" ? "لعبة صفية" : "لعبة الطالب")}
          {phase === "play" && kind !== "memory" && ` · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`}
        </p>
      </div>
      {onExit && (
        <button onClick={onExit} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-white/5">
          <X className="h-3.5 w-3.5" />
          خروج
        </button>
      )}
    </div>
  );

  const scoreboard = (
    <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-3">
      {teams.map((team, teamIndex) => (
        <div
          key={team.name}
          className={[
            "flex min-w-[110px] flex-col items-center rounded-xl border px-4 py-2",
            teamIndex === turn && phase === "play" ? "border-brand-400/60 bg-brand-500/15" : "border-white/10 bg-white/5",
          ].join(" ")}
        >
          <span className="text-[11px] text-slate-300">{team.name}</span>
          <span className="text-xl font-black text-white">{team.score}</span>
        </div>
      ))}
    </div>
  );

  if (kind === "teams") {
    if (phase === "setup") {
      return (
        <div className="flex min-h-[70vh] flex-col rounded-2xl border border-white/10 bg-ink-900 text-white">
          {header}
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <Trophy className="h-10 w-10 text-amber-300" />
            <h2 className="text-xl font-extrabold">مسابقة الفرق</h2>
            <p className="max-w-sm text-xs leading-6 text-slate-400">
              {questions.length} سؤالًا. كل فريق يجيب بالدور، والإجابة الصح بتضيف نقاط. اضبط أسماء الفرق وابدأ.
            </p>
            <div className="w-full max-w-sm space-y-2">
              {teams.map((team, teamIndex) => (
                <input
                  key={teamIndex}
                  value={team.name}
                  onChange={(event) => setTeams((current) => current.map((item, itemIndex) => (itemIndex === teamIndex ? { ...item, name: event.target.value } : item)))}
                  className="w-full rounded-xl border border-white/10 bg-ink-800 px-3 py-2.5 text-sm text-white outline-none focus:border-brand-400/60"
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button onClick={() => setTeams((current) => [...current, { name: `فريق ${["ج", "د", "هـ"][current.length - 2] || current.length + 1}`, score: 0 }])} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/5" disabled={teams.length >= 4}>
                + فريق
              </button>
              <button onClick={() => setPhase("play")} className="rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 px-6 py-2.5 text-sm font-bold text-white hover:opacity-90">
                ابدأ اللعبة
              </button>
            </div>
          </div>
        </div>
      );
    }
    if (phase === "done") {
      const winner = [...teams].sort((a, b) => b.score - a.score)[0];
      return (
        <div className="flex min-h-[70vh] flex-col rounded-2xl border border-white/10 bg-ink-900 text-white">
          {header}
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <Trophy className="h-12 w-12 text-amber-300" />
            <h2 className="text-2xl font-extrabold">الفريق الفايز: {winner?.name}</h2>
            <div className="flex flex-wrap justify-center gap-2">
              {[...teams].sort((a, b) => b.score - a.score).map((team) => (
                <div key={team.name} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm">
                  {team.name}: <b>{team.score}</b>
                </div>
              ))}
            </div>
            <button onClick={restart} className="mt-2 flex items-center gap-2 rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white">
              <RotateCcw className="h-4 w-4" />
              لعبة جديدة
            </button>
          </div>
        </div>
      );
    }
    const question = questions[index] || {};
    return (
      <div className="flex min-h-[70vh] flex-col rounded-2xl border border-white/10 bg-ink-900 text-white">
        {header}
        {scoreboard}
        <div className="flex flex-1 flex-col gap-4 p-4">
          <p className="text-center text-[11px] text-slate-400">
            الدور على <b className="text-brand-300">{teams[turn]?.name}</b> · سؤال {index + 1} من {questions.length}
          </p>
          <h2 className="rounded-2xl border border-white/10 bg-ink-800 p-5 text-center text-lg font-extrabold leading-8">{question.stem}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {(question.options || []).map((option, optionIndex) => {
              const isCorrect = optionIndex === question.correctIndex;
              const state = selected === null ? "idle" : isCorrect ? "correct" : selected === optionIndex ? "wrong" : "idle";
              return (
                <button
                  key={optionIndex}
                  onClick={() => answerTeams(optionIndex)}
                  className={[
                    "rounded-xl border px-4 py-3 text-right text-sm font-bold transition",
                    state === "correct"
                      ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-100"
                      : state === "wrong"
                        ? "border-rose-400/60 bg-rose-500/20 text-rose-100"
                        : "border-white/10 bg-ink-800 hover:bg-ink-750",
                  ].join(" ")}
                >
                  <span className="ml-1 text-slate-400">({letters[optionIndex] || optionIndex + 1})</span>
                  {option}
                </button>
              );
            })}
          </div>
          {selected !== null && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-ink-800/60 px-4 py-3">
              <p className="text-[11px] text-slate-300">
                {selected === question.correctIndex ? "إجابة صحيحة ✅" : "إجابة غلط ❌"}
                {question.explain ? ` — ${question.explain}` : ""}
              </p>
              <button onClick={nextTeamsQuestion} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-bold text-white">
                التالي
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (kind === "truefalse") {
    if (phase === "done") {
      return (
        <div className="flex min-h-[70vh] flex-col rounded-2xl border border-white/10 bg-ink-900 text-white">
          {header}
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <Sparkles className="h-12 w-12 text-amber-300" />
            <h2 className="text-2xl font-extrabold">{score} نقطة</h2>
            <p className="text-xs text-slate-400">أطول سلسلة إجابات صح: {best} · الزمن {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}</p>
            <button onClick={restart} className="mt-2 flex items-center gap-2 rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white">
              <RotateCcw className="h-4 w-4" />
              العب تاني
            </button>
          </div>
        </div>
      );
    }
    const statement = statements[index] || {};
    return (
      <div className="flex min-h-[70vh] flex-col rounded-2xl border border-white/10 bg-ink-900 text-white">
        {header}
        <div className="flex items-center justify-between px-4 py-3 text-[11px] text-slate-400">
          <span>
            سؤال {index + 1} من {statements.length}
          </span>
          <span className="flex items-center gap-2">
            <span className="rounded-lg bg-white/5 px-2 py-1">النقاط: {score}</span>
            <span className="flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1">
              <Timer className="h-3 w-3" />
              {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
            </span>
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-5 p-4">
          <h2 className="rounded-2xl border border-white/10 bg-ink-800 p-6 text-center text-xl font-extrabold leading-9">{statement.text}</h2>
          <div className="grid grid-cols-2 gap-3">
            {[true, false].map((value) => {
              const isRight = value === statement.answer;
              const state = selected === null ? "idle" : isRight ? "correct" : selected === value ? "wrong" : "idle";
              return (
                <button
                  key={String(value)}
                  onClick={() => answerTrueFalse(value)}
                  className={[
                    "rounded-2xl border py-6 text-lg font-black transition",
                    state === "correct"
                      ? "border-emerald-400/60 bg-emerald-500/25 text-emerald-100"
                      : state === "wrong"
                        ? "border-rose-400/60 bg-rose-500/25 text-rose-100"
                        : "border-white/10 bg-ink-800 hover:bg-ink-750",
                  ].join(" ")}
                >
                  {value ? "صح ✓" : "غلط ✗"}
                </button>
              );
            })}
          </div>
          {selected !== null && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-ink-800/60 px-4 py-3">
              <p className="text-[11px] text-slate-300">{statement.explain || (selected === statement.answer ? "صح" : `الإجابة الصح: ${statement.answer ? "صح" : "غلط"}`)}</p>
              <button onClick={nextStatement} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-bold text-white">
                التالي
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ذاكرة المصطلحات
  if (phase === "done") {
    return (
      <div className="flex min-h-[70vh] flex-col rounded-2xl border border-white/10 bg-ink-900 text-white">
        {header}
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <Check className="h-12 w-12 text-emerald-400" />
          <h2 className="text-2xl font-extrabold">خلصت الذاكرة في {moves} محاولة</h2>
          <p className="text-xs text-slate-400">الزمن {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}</p>
          <button onClick={restart} className="mt-2 flex items-center gap-2 rounded-xl bg-gradient-to-l from-brand-600 to-brand-500 px-5 py-2.5 text-sm font-bold text-white">
            <RotateCcw className="h-4 w-4" />
            العب تاني
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] flex-col rounded-2xl border border-white/10 bg-ink-900 text-white">
      {header}
      <div className="flex items-center justify-between px-4 py-3 text-[11px] text-slate-400">
        <span>المحاولات: {moves}</span>
        <span>
          اتطابق {matched.length} من {pairs.length}
        </span>
      </div>
      <div className="grid flex-1 grid-cols-3 gap-2 p-3 sm:grid-cols-4">
        {cards.map((card) => {
          const isOpen = flipped.includes(card.key) || matched.includes(card.pair);
          return (
            <button
              key={card.key}
              onClick={() => flipCard(card)}
              className={[
                "flex min-h-[86px] items-center justify-center rounded-xl border p-2 text-center text-[11px] font-bold leading-5 transition",
                matched.includes(card.pair)
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-50"
                  : isOpen
                    ? "border-brand-400/50 bg-ink-800 text-white"
                    : "border-white/10 bg-gradient-to-br from-brand-600/40 to-ink-800 text-transparent",
              ].join(" ")}
            >
              {isOpen ? card.text : "؟"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
