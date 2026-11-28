import { useEffect, useState } from "react";
import { Loader2, Gamepad2, AlertTriangle } from "lucide-react";
import { getGameByCode } from "@/lib/api";
import GamePlayer from "@/components/GamePlayer";

// صفحة الطالب: يفتح رابط اللعبة بكودها من غير تسجيل دخول
export default function PublicGame({ code }) {
  const [game, setGame] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    getGameByCode(code)
      .then((data) => alive && setGame(data))
      .catch((err) => alive && setError(err?.message || "اللعبة غير موجودة"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [code]);

  return (
    <div className="min-h-screen bg-ink-950 p-3 text-white sm:p-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-3 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <Gamepad2 className="h-4 w-4 text-brand-400" />
          لعبة من دفتر AI · كود {String(code).toUpperCase()}
        </div>
        {loading ? (
          <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin" />
            جارٍ تحميل اللعبة...
          </div>
        ) : error ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center">
            <AlertTriangle className="h-8 w-8 text-amber-300" />
            <p className="text-sm font-bold">{error}</p>
            <p className="text-xs text-slate-400">اتأكد من الكود مع المدرس وجرّب تاني.</p>
          </div>
        ) : (
          <GamePlayer game={game} mode="student" />
        )}
      </div>
    </div>
  );
}
