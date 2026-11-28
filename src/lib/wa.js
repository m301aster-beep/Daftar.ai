// روابط واتساب مجانية: المدرس بيضغط الرابط فيفتح واتساب برسالة جاهزة لولي الأمر.
// مفيش أي API مدفوع مستخدم هنا.
export function normalizePhone(phone) {
  const digits = String(phone || "").replace(/[^\d]/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `20${digits.slice(1)}`;
  return digits;
}

export function whatsappLink(phone, message) {
  const normalized = normalizePhone(phone);
  if (!normalized) return "";
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function absenceMessage({ studentName, groupName, date, teacherName }) {
  return `حضرتك، الطالب ${studentName} لم يحضر مجموعة ${groupName} بتاريخ ${date}. للتواصل: ${teacherName || "المدرس"}.`;
}

export function paymentMessage({ studentName, period, amount, remaining, teacherName }) {
  const base = remaining > 0
    ? `حضرتك، متأخرات ${studentName} عن شهر ${period}: ${remaining} جنيه.`
    : `حضرتك، تم تسجيل سداد ${studentName} لشهر ${period} بمبلغ ${amount} جنيه. شكراً.`;
  return `${base} — ${teacherName || "المدرس"}.`;
}
