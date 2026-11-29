// Hàm máy chủ (Vercel): gợi ý tiêu đề ảnh bằng Gemini — KEY CHỈ nằm ở biến môi trường GEMINI_API_KEY.
// Trình duyệt gọi POST /api/goi-y {noiDung, chuDe}; lỗi/không có key → app tự dùng cách lọc cũ (0 tín dụng).
"use strict";

const MODELS = [process.env.GEMINI_MODEL, "gemini-flash-lite-latest", "gemini-2.5-flash-lite", "gemini-2.0-flash-lite"].filter(Boolean);
const GIOI_HAN_IP = 6;      // lượt / phút / người dùng
const GIOI_HAN_TONG = 12;   // lượt / phút cả app (dưới hạn mức gói miễn phí)
const lich = { tong: [], ip: new Map() };

function conLuot(ip) {
  const now = Date.now(), cu = now - 60000;
  lich.tong = lich.tong.filter((t) => t > cu);
  const ds = (lich.ip.get(ip) || []).filter((t) => t > cu);
  if (lich.tong.length >= GIOI_HAN_TONG || ds.length >= GIOI_HAN_IP) return false;
  lich.tong.push(now); ds.push(now); lich.ip.set(ip, ds);
  return true;
}

function loiNhac(noiDung, chuDe) {
  const nguon = noiDung
    ? `Nội dung bài viết của người dùng:\n"""${noiDung}"""\nHãy rút ra các câu đắt nhất từ nội dung này (giữ đúng ý, không bịa số liệu).`
    : `Chưa có nội dung. Chủ đề ảnh: "${chuDe || "AI cho giáo viên"}". Hãy tự viết câu hợp chủ đề.`;
  return `Bạn viết tiêu đề đặt lên ảnh đăng mạng xã hội cho giáo viên Việt Nam, giọng trang trọng, tích cực, không hứa hẹn quá đà, không chính trị/tôn giáo.
${nguon}
Trả về JSON: {"goiY":[{"tieuDe":"...","to":"...","lyDo":"..."}]} gồm đúng 4 gợi ý.
- tieuDe: tiếng Việt có dấu, 5–12 từ, không dấu chấm cuối, không emoji, không dấu ngoặc kép.
- to: một cụm 1–4 từ NẰM NGUYÊN VĂN trong tieuDe, là chỗ đáng tô màu nhất.
- lyDo: vì sao câu này hút (tối đa 8 từ).`;
}

async function goiGemini(key, prompt) {
  let loiCuoi = "";
  for (const model of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.8, maxOutputTokens: 600, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (r.status === 404) { loiCuoi = "model " + model + " không có"; continue; }
    if (!r.ok) throw new Error("Gemini " + r.status);
    const j = await r.json();
    const text = j?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    return { model, data: JSON.parse(text) };
  }
  throw new Error(loiCuoi || "không gọi được model");
}

function thanhMarkup(g) {
  const tieuDe = String(g.tieuDe || "").replace(/[*"“”]/g, "").replace(/[.。]+$/, "").trim();
  const to = String(g.to || "").replace(/[*"“”]/g, "").trim();
  if (tieuDe.split(/\s+/).length < 3 || tieuDe.length > 90) return null;
  const i = to ? tieuDe.toLowerCase().indexOf(to.toLowerCase()) : -1;
  const markup = i >= 0 && to.length < tieuDe.length
    ? tieuDe.slice(0, i) + "**" + tieuDe.slice(i, i + to.length) + "**" + tieuDe.slice(i + to.length)
    : tieuDe;
  return { markup, ly_do: "AI Gemini: " + String(g.lyDo || "câu gợi ý").slice(0, 60) };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(JSON.stringify({ loi: "Chỉ nhận POST" })); }
  const key = process.env.GEMINI_API_KEY;
  if (!key) { res.statusCode = 503; return res.end(JSON.stringify({ loi: "chua-co-key" })); }
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  if (!conLuot(ip)) { res.statusCode = 429; return res.end(JSON.stringify({ loi: "qua-nhieu-luot" })); }
  try {
    const body = typeof req.body === "object" && req.body ? req.body : JSON.parse(req.body || "{}");
    const noiDung = String(body.noiDung || "").slice(0, 3000);
    const chuDe = String(body.chuDe || "").slice(0, 60);
    const { model, data } = await goiGemini(key, loiNhac(noiDung, chuDe));
    const goiY = (Array.isArray(data.goiY) ? data.goiY : []).map(thanhMarkup).filter(Boolean).slice(0, 4);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.statusCode = goiY.length ? 200 : 502;
    res.end(JSON.stringify({ goiY, model }));
  } catch (e) {
    res.statusCode = 502;
    res.end(JSON.stringify({ loi: "ai-loi", chiTiet: String(e.message || e).slice(0, 120) }));
  }
};
