const API_URL = (import.meta.env.VITE_API_URL || "https://daftar-ai-api.m301aster-ai.workers.dev").replace(/\/$/, "");

export const apiConfig = {
  baseUrl: API_URL,
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || "",
  ready: Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID),
};

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem("daftar-teacher-session") || "null");
  } catch {
    return null;
  }
}

export function saveSession(session) {
  localStorage.setItem("daftar-teacher-session", JSON.stringify(session));
  return session;
}

export function clearSession() {
  localStorage.removeItem("daftar-teacher-session");
}

export async function apiRequest(path, options = {}) {
  const { timeoutMs = 30000, signal: externalSignal, ...requestOptions } = options;
  const session = getSession();
  const headers = {
    "content-type": "application/json",
    ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
    ...(requestOptions.headers || {}),
  };
  const controller = new AbortController();
  const abortFromExternal = () => controller.abort();
  externalSignal?.addEventListener("abort", abortFromExternal, { once: true });
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_URL}${path}`, { ...requestOptions, headers, signal: controller.signal });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "تعذر الاتصال بالخادم");
    return body;
  } catch (error) {
    if (error?.name === "AbortError") throw new Error("انتهت مهلة الاتصال. تحقق من اتصال الخادم وحاول مرة أخرى.");
    throw error;
  } finally {
    window.clearTimeout(timeout);
    externalSignal?.removeEventListener("abort", abortFromExternal);
  }
}

export async function signInWithGoogle(credential) {
  const response = await apiRequest("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
  return saveSession(response);
}

export async function signInWithFirebase(token, user, identity = {}) {
  const response = await apiRequest("/api/auth/firebase", {
    method: "POST",
    timeoutMs: 60000,
    body: JSON.stringify({ token, user: { name: identity.teacherName || user.displayName, email: user.email, picture: user.photoURL, ...identity } }),
  });
  return saveSession(response);
}

export async function uploadTeacherImage(file, kind = "image") {
  const session = getSession();
  if (!session?.token) throw new Error("يجب تسجيل الدخول قبل رفع الصورة");
  const form = new FormData();
  form.append("file", file);
  form.append("kind", kind);
  const response = await fetch(`${API_URL}/api/media/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.token}` },
    body: form,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "تعذر رفع الصورة");
  return body.url;
}

/* ===================== الطلاب ===================== */

export async function listStudents() {
  const response = await apiRequest("/api/students");
  return response.data || [];
}

export async function createStudent(student) {
  const response = await apiRequest("/api/students", { method: "POST", body: JSON.stringify(student) });
  return response.data;
}

export async function updateStudent(id, changes) {
  const response = await apiRequest(`/api/students/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(changes) });
  return response.data;
}

export async function archiveStudent(id) {
  return apiRequest(`/api/students/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/* ===================== المحتوى ===================== */

export async function listContent() {
  const response = await apiRequest("/api/content");
  return response.data || [];
}

export async function createContent(payload) {
  const response = await apiRequest("/api/content", { method: "POST", body: JSON.stringify(payload) });
  return response.data;
}

export async function updateContent(id, changes) {
  const response = await apiRequest(`/api/content/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(changes) });
  return response.data;
}

/* ===================== الإعدادات ===================== */

export async function loadSettings() {
  const response = await apiRequest("/api/settings");
  const map = {};
  (response.data || []).forEach((row) => {
    map[row.key] = row.value;
  });
  return map;
}

export async function saveSetting(key, value) {
  const response = await apiRequest("/api/settings", { method: "POST", body: JSON.stringify({ key, value }) });
  return response.data;
}

/* ===================== تجميع بيانات مساحة العمل ===================== */

export async function loadWorkspace() {
  const [dashboard, students, content] = await Promise.all([
    apiRequest("/api/dashboard"),
    apiRequest("/api/students"),
    apiRequest("/api/content"),
  ]);
  return { dashboard, students: students.data || [], content: content.data || [] };
}

export async function loadTeacherData() {
  const [dashboard, students] = await Promise.all([
    apiRequest("/api/dashboard"),
    apiRequest("/api/students"),
  ]);
  return { dashboard, students: students.data || [] };
}

export function decodeGoogleCredential(credential) {
  try {
    const payload = credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(atob(payload).split("").map((char) => `%${(`00${char.charCodeAt(0).toString(16)}`).slice(-2)}`).join("")));
  } catch {
    return null;
  }
}

export async function getAIStatus() {
  try {
    return await apiRequest("/api/ai/status", { timeoutMs: 15000 });
  } catch {
    return { configured: false, provider: "xai" };
  }
}

// توليد حقيقي عبر Groq. لو المفتاح غير مضبوط على السيرفر
// ترجع data = null و fallback = "local" فيستخدم الاستوديو المحرك المحلي.
export async function generateWithAI(tool, params) {
  try {
    return await apiRequest("/api/ai/generate", {
      method: "POST",
      body: JSON.stringify({ tool, params }),
      timeoutMs: 120000,
    });
  } catch (error) {
    return { data: null, provider: "none", fallback: "local", reason: error.message };
  }
}

// ===== المجموعات والحضور والتحصيل =====
export async function listGroups() { return apiRequest("/api/groups"); }
export async function createGroup(payload) { return apiRequest("/api/groups", { method: "POST", body: JSON.stringify(payload) }); }
export async function updateGroup(id, payload) { return apiRequest(`/api/groups/${id}`, { method: "PATCH", body: JSON.stringify(payload) }); }
export async function archiveGroup(id) { return apiRequest(`/api/groups/${id}`, { method: "DELETE" }); }
export async function listGroupStudents(id) { return apiRequest(`/api/groups/${id}/students`); }
export async function enrollStudents(id, studentIds) { return apiRequest(`/api/groups/${id}/students`, { method: "POST", body: JSON.stringify({ student_ids: studentIds }) }); }
export async function removeGroupStudent(id, studentId) { return apiRequest(`/api/groups/${id}/students/${studentId}`, { method: "DELETE" }); }
export async function getAttendance(groupId, date) { return apiRequest(`/api/attendance?group_id=${encodeURIComponent(groupId)}&date=${encodeURIComponent(date)}`); }
export async function saveAttendance(payload) { return apiRequest("/api/attendance", { method: "POST", body: JSON.stringify(payload) }); }
export async function attendanceSummary(groupId) { return apiRequest(`/api/attendance/summary${groupId ? `?group_id=${encodeURIComponent(groupId)}` : ""}`); }
export async function listPayments(period) { return apiRequest(`/api/payments?period=${encodeURIComponent(period)}`); }
export async function createPayment(payload) { return apiRequest("/api/payments", { method: "POST", body: JSON.stringify(payload) }); }
export async function updatePayment(id, payload) { return apiRequest(`/api/payments/${id}`, { method: "PATCH", body: JSON.stringify(payload) }); }
export async function deletePayment(id) { return apiRequest(`/api/payments/${id}`, { method: "DELETE" }); }
export async function listQuestions(params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
  return apiRequest(`/api/question-bank${query ? `?${query}` : ""}`);
}
export async function saveQuestions(items) { return apiRequest("/api/question-bank", { method: "POST", body: JSON.stringify(items) }); }
export async function deleteQuestion(id) { return apiRequest(`/api/question-bank/${id}`, { method: "DELETE" }); }
/* ===================== الألعاب التعليمية ===================== */

export async function listGames() { return apiRequest("/api/games"); }

export async function createGame(payload) { return apiRequest("/api/games", { method: "POST", body: JSON.stringify(payload) }); }

export async function deleteGame(id) { return apiRequest(`/api/games/${encodeURIComponent(id)}`, { method: "DELETE" }); }

export async function generateGame(params) { return apiRequest("/api/ai/generate", { method: "POST", body: JSON.stringify({ tool: "game", params }) }); }

// فتح لعبة بكودها من غير تسجيل دخول (لطلبة الفصل)
export async function getGameByCode(code) {
  const response = await fetch(`${API_URL}/api/play/${encodeURIComponent(String(code).trim().toUpperCase())}`);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "اللعبة غير موجودة أو اتشالت");
  return body.data;
}

export async function updateProfile(payload) { return apiRequest("/api/profile", { method: "PATCH", body: JSON.stringify(payload) }); }
