import axios from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
});

// Attach JWT from localStorage on every request
apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("si_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-handle 401
apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("si_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// ── Posts ────────────────────────────────────────────────────────────────────
export async function getPosts(params: Record<string, any> = {}) {
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") clean[k] = v;
  }
  const res = await apiClient.get("/posts", { params: clean });
  return res.data;
}

export async function getPost(id: string) {
  const res = await apiClient.get(`/posts/${id}`);
  return res.data.data;
}

// ── Analytics ────────────────────────────────────────────────────────────────
export async function getAnalytics() {
  const res = await apiClient.get("/analytics");
  return res.data.data;
}

export async function getClusters() {
  const res = await apiClient.get("/analytics/clusters");
  return res.data.data;
}

export async function getTrending() {
  const res = await apiClient.get("/trending");
  return res.data.data;
}

// ── Translate ────────────────────────────────────────────────────────────────
export async function translatePost(postId: string, targetLang: string): Promise<string> {
  const res = await apiClient.post("/translate", { postId, targetLang });
  return res.data.translated;
}

// ── Scrape trigger ───────────────────────────────────────────────────────────
export async function triggerScrape(platforms?: string[]) {
  const res = await apiClient.post("/scrape", { platforms });
  return res.data;
}

// ── Export ───────────────────────────────────────────────────────────────────
export async function exportCSV() {
  const res = await apiClient.get("/export/csv", { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([res.data]));
  const a = document.createElement("a");
  a.href = url;
  a.download = `social_intel_${Date.now()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function exportPDF() {
  const res = await apiClient.get("/export/pdf", { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `social_intel_report_${Date.now()}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ── Auth ────────────────────────────────────────────────────────────────────
export async function login(email: string, password: string) {
  const res = await apiClient.post("/auth/login", { email, password });
  const { token, user } = res.data;
  if (typeof window !== "undefined") localStorage.setItem("si_token", token);
  return user;
}

export async function register(name: string, email: string, password: string) {
  const res = await apiClient.post("/auth/register", { name, email, password });
  const { token, user } = res.data;
  if (typeof window !== "undefined") localStorage.setItem("si_token", token);
  return user;
}

export async function getMe() {
  const res = await apiClient.get("/auth/me");
  return res.data.user;
}
