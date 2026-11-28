// تحويل ورقة الدفتر (امتحان / ورقة عمل / تحضير) إلى ملف PDF حقيقي قابل للتحميل،
// ثم حفظه على الجهاز أو مشاركته على واتساب.
// الطريقة: رسم الورقة داخل الصفحة (html2canvas) ثم تجزئتها على صفحات A4 (jsPDF).
// الرسم بالكانفس يضمن ظهور الحروف العربية موصولة بشكل صحيح على كل الأجهزة.

import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { baseStyles, scopeCss, paperDoc, paperFilename } from "./paper";

const PAPER_WIDTH = 794; // عرض A4 بالبكسل عند 96dpi

async function renderPaperCanvas(bodyHtml) {
  const host = document.createElement("div");
  host.setAttribute("dir", "rtl");
  host.style.cssText = [
    "position:fixed",
    "top:0",
    "left:-10000px",
    `width:${PAPER_WIDTH}px`,
    "padding:24px 20px",
    "box-sizing:border-box",
    "background:#ffffff",
    "color:#111111",
    "z-index:-1",
  ].join(";");

  const style = document.createElement("style");
  style.textContent = scopeCss(baseStyles, ".daftar-paper") + "\n.daftar-paper{direction:rtl;color:#111;background:#fff;font-family:'Segoe UI',Tahoma,Arial,sans-serif;}";
  host.appendChild(style);

  const sheet = document.createElement("div");
  sheet.className = "daftar-paper";
  sheet.innerHTML = bodyHtml;
  host.appendChild(sheet);
  document.body.appendChild(host);

  try {
    if (document.fonts?.ready) await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    return await html2canvas(host, {
      scale: 2,
      backgroundColor: "#ffffff",
      logging: false,
      width: PAPER_WIDTH,
      windowWidth: PAPER_WIDTH,
      useCORS: true,
    });
  } finally {
    host.remove();
  }
}

function canvasToPdf(canvas) {
  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  const margin = 8;
  const pageWidth = 210;
  const pageHeight = 297;
  const contentWidth = pageWidth - margin * 2;
  const contentHeight = pageHeight - margin * 2;
  const pxPerMm = canvas.width / contentWidth;
  const sliceHeightPx = Math.floor(contentHeight * pxPerMm);

  let offset = 0;
  let page = 0;
  while (offset < canvas.height) {
    const height = Math.min(sliceHeightPx, canvas.height - offset);
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = height;
    const ctx = slice.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, slice.width, slice.height);
    ctx.drawImage(canvas, 0, offset, canvas.width, height, 0, 0, canvas.width, height);
    if (page > 0) pdf.addPage();
    pdf.addImage(slice.toDataURL("image/jpeg", 0.86), "JPEG", margin, margin, contentWidth, height / pxPerMm, undefined, "FAST");
    offset += height;
    page += 1;
  }
  return pdf;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error || new Error("تعذر قراءة الملف"));
    reader.readAsDataURL(blob);
  });
}

/**
 * يبني ملف PDF من مخرج الاستوديو.
 * @returns {Promise<{blob: Blob, filename: string, title: string}>}
 */
export async function buildPaperPdf({ result, teacherName = "", schoolName = "", duration = "", suffix = "" }) {
  if (!result) throw new Error("لا يوجد محتوى للتحميل");
  const doc = paperDoc({ result, teacherName, schoolName, duration });
  const canvas = await renderPaperCanvas(doc.body);
  const pdf = canvasToPdf(canvas);
  const blob = pdf.output("blob");
  return { blob, filename: paperFilename(result, suffix), title: doc.title };
}

// نسخة التطبيق القديمة (قبل جسر الملفات) مش بتقدر تنزّل من الـ WebView، فنقول للمعلم يحدّث
function isAndroidWebView() {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  return /Android/.test(ua) && /; wv\)/.test(ua);
}

const UPDATE_HINT = "تحميل الملف محتاج آخر نسخة من تطبيق دفتر. نزّل التحديث (APK) من صفحة الإصدارات على GitHub، وبعد كده الزرار هيشتغل.";

/** يحفظ ملف PDF على الجهاز (تطبيق أندرويد أو المتصفح). */
export async function savePdf({ blob, filename }) {
  const native = typeof window !== "undefined" ? window.DaftarNative : null;
  if (native?.saveFile) {
    const base64 = await blobToBase64(blob);
    native.saveFile(base64, filename, "application/pdf");
    return "device";
  }
  if (isAndroidWebView()) throw new Error(UPDATE_HINT);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
  return "browser";
}

/** يفتح قائمة المشاركة (واتساب وغيره) مع الملف مرفقًا. */
export async function sharePdf({ blob, filename, text = "", title = "" }) {
  const native = typeof window !== "undefined" ? window.DaftarNative : null;
  if (native?.shareFile) {
    const base64 = await blobToBase64(blob);
    native.shareFile(base64, filename, "application/pdf", text);
    return "device";
  }
  const file = new File([blob], filename, { type: "application/pdf" });
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], text, title: title || filename });
    return "share";
  }
  await savePdf({ blob, filename });
  return "download";
}
