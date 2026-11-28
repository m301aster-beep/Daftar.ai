// توليد ورقة امتحان / ورقة عمل / تحضير درس جاهزة للطباعة أو للتحميل PDF
// بترويسة مصرية: المدرسة/المدرس، المادة، الصف، الزمن، جدول الدرجات، الأسئلة، ثم نموذج الإجابة.

const letters = ["أ", "ب", "ج", "د"];

function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export const baseStyles = `
  @page { size: A4; margin: 14mm 12mm; }
  body { font-family: "Segoe UI", Tahoma, Arial, sans-serif; color: #111; direction: rtl; }
  .sheet { max-width: 780px; margin: 0 auto; }
  .head { text-align: center; border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 10px; }
  .head h1 { font-size: 17px; margin: 0 0 4px; }
  .head .meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; font-size: 12px; margin-top: 6px; }
  .head .meta span { min-width: 45%; text-align: right; }
  .marks { width: 100%; border-collapse: collapse; margin: 10px 0 14px; font-size: 12px; }
  .marks th, .marks td { border: 1px solid #333; padding: 5px 6px; text-align: center; }
  .marks th { background: #f1f1f1; }
  h2 { font-size: 14px; margin: 16px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #999; }
  .q { margin: 0 0 12px; font-size: 13px; page-break-inside: avoid; }
  .q .stem { font-weight: 600; margin-bottom: 4px; }
  .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 18px; font-size: 12.5px; }
  .opts div { padding: 1px 0; }
  .essay { margin-bottom: 10px; font-size: 13px; page-break-inside: avoid; }
  .lines { border-bottom: 1px dotted #aaa; height: 22px; }
  .task { margin-bottom: 10px; font-size: 13px; page-break-inside: avoid; }
  .task .kind { font-weight: 700; }
  ul { margin: 4px 0 10px; padding-inline-start: 20px; font-size: 13px; }
  li { margin-bottom: 3px; }
  .foot { margin-top: 18px; text-align: center; font-size: 11px; color: #444; }
  .answers { page-break-before: always; }
  .answers .item { font-size: 12.5px; margin-bottom: 8px; }
  .badge { display: inline-block; font-size: 10px; border: 1px solid #888; border-radius: 4px; padding: 1px 5px; margin-inline-start: 6px; color: #444; }
  .total { font-size: 13px; font-weight: 700; margin-top: 6px; }
`;

/**
 * يحوّل قواعد CSS إلى قواعد محصورة داخل عنصر معيّن، حتى لا تتسرّب تنسيقات
 * الورقة إلى واجهة التطبيق عند الرسم داخل الصفحة نفسها (تحميل PDF).
 */
export function scopeCss(css, scope) {
  return css
    .replace(/@page\s*\{[^}]*\}/g, "")
    .replace(/(^|\})\s*([^{}@]+)\s*\{/g, (match, brace, selectors) => {
      const scoped = selectors
        .split(",")
        .map((selector) => selector.trim())
        .filter(Boolean)
        .map((selector) => (selector === "body" ? scope : `${scope} ${selector}`))
        .join(", ");
      return `${brace}${scoped}{`;
    });
}

function documentHtml(title, bodyHtml) {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${baseStyles}</style></head><body>${bodyHtml}</body></html>`;
}

function openPrint(title, bodyHtml) {
  const win = window.open("", "_blank", "width=900,height=1000");
  if (!win) return false;
  win.document.write(documentHtml(title, bodyHtml));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 350);
  return true;
}

function header({ meta, teacherName, schoolName, duration }) {
  return `<div class="head">
    <h1>${esc(meta.title || "ورقة امتحان")}</h1>
    <div class="meta">
      <span>المدرسة / السنتر: ${esc(schoolName || "—")}</span>
      <span>المدرس: ${esc(teacherName || "—")}</span>
      <span>المادة: ${esc(meta.subject || "—")}</span>
      <span>الصف: ${esc(meta.grade || "—")}</span>
      <span>الزمن: ${esc(duration || meta.duration || "ساعة")}</span>
      <span>التاريخ: ${esc(meta.date || new Date().toLocaleDateString("ar-EG"))}</span>
    </div>
  </div>`;
}

export function examDoc({ result, teacherName = "", schoolName = "", duration = "" }) {
  const meta = result.meta || {};
  const mcqs = result.mcqs || [];
  const essays = result.essays || [];
  const totalMarks = result.totalMarks || 0;

  const marksRows = [
    `<tr><th>السؤال</th><th>النوع</th><th>عدد الأسئلة</th><th>الدرجة</th></tr>`,
    `<tr><td>الأول</td><td>اختيار من متعدد</td><td>${mcqs.length}</td><td>${mcqs.reduce((sum, q) => sum + (Number(q.marks) || 1), 0)}</td></tr>`,
  ];
  if (essays.length) marksRows.push(`<tr><td>الثاني</td><td>أسئلة مقالية</td><td>${essays.length}</td><td>${essays.reduce((sum, q) => sum + (Number(q.marks) || 0), 0)}</td></tr>`);
  marksRows.push(`<tr><td colspan="3">الإجمالي</td><td>${totalMarks || mcqs.length + essays.length}</td></tr>`);

  const questionsHtml = mcqs.map((q, index) => `
    <div class="q">
      <div class="stem">${index + 1}) ${esc(q.stem || q.question || "")} <span class="badge">${Number(q.marks) || 1} درجة</span></div>
      <div class="opts">${(q.options || []).map((option, optionIndex) => `<div>(${letters[optionIndex] || optionIndex + 1}) ${esc(option)}</div>`).join("")}</div>
    </div>`).join("");

  const essaysHtml = essays.length ? `<h2>السؤال الثاني: أسئلة مقالية</h2>` + essays.map((q, index) => `
    <div class="essay">
      <div class="stem">${mcqs.length + index + 1}) ${esc(q.stem || q.question || "")} <span class="badge">${Number(q.marks) || 4} درجة</span></div>
      <div class="lines"></div><div class="lines"></div><div class="lines"></div>
    </div>`).join("") : "";

  const answersHtml = `
    <div class="answers">
      <h2>نموذج الإجابة</h2>
      ${mcqs.map((q, index) => `<div class="item">${index + 1}) الإجابة الصحيحة: (${letters[q.correctIndex] || "?"}) ${esc((q.options || [])[q.correctIndex] || "")}</div>`).join("")}
      ${essays.map((q, index) => `<div class="item">${mcqs.length + index + 1}) ${esc(q.modelAnswer || "إجابة نموذجية حسب معايير التصحيح.")}</div>`).join("")}
      <p class="foot">تصحيح: ${esc(teacherName || "المدرس")} — Daftar AI</p>
    </div>`;

  const body = `<div class="sheet">
    ${header({ meta, teacherName, schoolName, duration })}
    <table class="marks">${marksRows.join("")}</table>
    <h2>السؤال الأول: اختر الإجابة الصحيحة</h2>
    ${questionsHtml}
    ${essaysHtml}
    <p class="foot">انتهت الأسئلة — بالتوفيق</p>
    ${answersHtml}
  </div>`;
  return { title: meta.title || "ورقة امتحان", body };
}

export function worksheetDoc({ result, teacherName = "", schoolName = "" }) {
  const meta = result.meta || {};
  const tasks = result.tasks || [];
  const body = `<div class="sheet">
    ${header({ meta, teacherName, schoolName })}
    <h2>الأنشطة</h2>
    ${tasks.map((task, index) => `<div class="task"><span class="kind">${index + 1}) ${esc(task.kind || "نشاط")}:</span> ${esc(task.text || "")}<div class="lines"></div></div>`).join("")}
    <p class="foot">ورقة عمل — ${esc(meta.purpose || "تدريبات")}</p>
    <div class="answers">
      <h2>نموذج الإجابة</h2>
      ${tasks.map((task, index) => `<div class="item">${index + 1}) ${esc(task.answer || "تُصحح وفق معايير المعلم.")}</div>`).join("")}
    </div>
  </div>`;
  return { title: meta.title || "ورقة عمل", body };
}

export function lessonDoc({ result, teacherName = "", schoolName = "" }) {
  const meta = result.meta || {};
  const sections = result.sections || {};
  const list = (items) => `<ul>${(items || []).map((item) => `<li>${esc(typeof item === "string" ? item : item.title || item.text || "")}</li>`).join("")}</ul>`;
  const body = `<div class="sheet">
    ${header({ meta, teacherName, schoolName, duration: meta.duration })}
    <h2>نواتج التعلم</h2>${list(sections.objectives)}
    <h2>التهيئة</h2><p class="task">${esc(sections.hook || "")}</p>
    <h2>خطوات العرض</h2>${list(sections.presentation)}
    <h2>الاستراتيجية</h2><p class="task">${esc(sections.strategyNote || "")}</p>
    <h2>أنشطة إثرائية</h2>${list(sections.enrichment)}
    <h2>التقويم</h2>${list(sections.assessment)}
    <p class="foot">تحضير درس — ${esc(teacherName || "")}</p>
  </div>`;
  return { title: meta.title || "تحضير درس", body };
}

/** يختار شكل الورقة المناسب حسب نوع المخرج. */
export function paperDoc({ result, teacherName, schoolName, duration }) {
  const type = String(result?.meta?.type || "");
  if (type.includes("اختبار")) return examDoc({ result, teacherName, schoolName, duration });
  if (type.includes("تحضير")) return lessonDoc({ result, teacherName, schoolName });
  return worksheetDoc({ result, teacherName, schoolName });
}

export function printExamPaper(args) {
  if (!args?.result) return false;
  const doc = examDoc(args);
  return openPrint(doc.title, doc.body);
}

export function printWorksheetPaper(args) {
  if (!args?.result) return false;
  const doc = worksheetDoc(args);
  return openPrint(doc.title, doc.body);
}

export function printLessonPaper(args) {
  if (!args?.result) return false;
  const doc = lessonDoc(args);
  return openPrint(doc.title, doc.body);
}

export function printPaper(args) {
  if (!args?.result) return false;
  const doc = paperDoc(args);
  return openPrint(doc.title, doc.body);
}

// طباعة مجموعة أسئلة مختارة من بنك الأسئلة كورقة امتحان
export function printQuestionsPaper({ questions = [], title = "ورقة أسئلة", teacherName = "", schoolName = "", subject = "", grade = "" }) {
  if (!questions.length) return false;
  const mcqs = questions.map((item) => item.payload || item).filter((q) => q && (q.stem || q.question));
  const body = `<div class="sheet">
    ${header({ meta: { title, subject, grade }, teacherName, schoolName })}
    <h2>الأسئلة</h2>
    ${mcqs.map((q, index) => `<div class="q"><div class="stem">${index + 1}) ${esc(q.stem || q.question || "")}</div>
      <div class="opts">${(q.options || []).map((option, optionIndex) => `<div>(${letters[optionIndex] || optionIndex + 1}) ${option}</div>`).join("")}</div></div>`).join("")}
    <div class="answers"><h2>نموذج الإجابة</h2>
      ${mcqs.map((q, index) => {
        const hasOptions = Array.isArray(q.options) && q.options.length > 0;
        const answer = hasOptions ? `(${letters[q.correctIndex] || "?"}) ${esc(q.options[q.correctIndex] || "")}` : esc(q.modelAnswer || "إجابة نموذجية حسب معايير التصحيح.");
        return `<div class="item">${index + 1}) ${answer}</div>`;
      }).join("")}
    </div>
  </div>`;
  return openPrint(title, body);
}

/** نص عادي للمخرج، يُستخدم في رسائل واتساب للطلبة. */
export function resultText(result) {
  if (!result) return "";
  const meta = result.meta || {};
  const lines = [meta.title || "محتوى تعليمي", [meta.subject, meta.grade].filter(Boolean).join(" — "), ""];
  (result.mcqs || []).forEach((item, index) => {
    lines.push(`${index + 1}) ${item.stem || item.question || ""}`);
    (item.options || []).forEach((option, optionIndex) => lines.push(`   (${letters[optionIndex] || optionIndex + 1}) ${option}`));
  });
  (result.essays || []).forEach((item, index) => lines.push(`${(result.mcqs || []).length + index + 1}) ${item.stem || item.question || ""} (${Number(item.marks) || 4} درجات)`));
  const sections = result.sections || {};
  const addList = (title, items) => {
    if (!items?.length) return;
    lines.push("", title);
    items.forEach((item, index) => lines.push(`${index + 1}) ${typeof item === "string" ? item : item.title || item.text || ""}`));
  };
  if (sections.hook) lines.push("", "التهيئة", sections.hook);
  addList("نواتج التعلم", sections.objectives);
  addList("خطوات العرض", sections.presentation);
  if (sections.strategyNote) lines.push("", "الاستراتيجية", sections.strategyNote);
  addList("أنشطة إثرائية", sections.enrichment);
  addList("التقويم", sections.assessment);
  (result.tasks || []).forEach((task, index) => lines.push(`${index + 1}) ${task.kind ? task.kind + ": " : ""}${task.text || ""}`));
  (result.steps || []).forEach((step, index) => lines.push(`${index + 1}) ${typeof step === "string" ? step : step.title || step.text || ""}`));
  (result.items || []).forEach((item, index) => lines.push(`${index + 1}) ${typeof item === "string" ? item : item.title || item.text || ""}`));
  return lines.filter((line, index, all) => !(line === "" && all[index - 1] === "")).join("\n").trim();
}

/** اسم ملف آمن من عنوان المخرج. */
export function paperFilename(result, suffix = "") {
  const title = result?.meta?.title || "daftar-paper";
  const safe = String(title).replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 60);
  return `${safe}${suffix ? `-${suffix}` : ""}.pdf`;
}
