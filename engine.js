/* ============================================================
   BỘ MÁY ẢNH THƯƠNG HIỆU
   - chonTieuDe: lọc nội dung → tiêu đề ngắn + 1 cụm tô màu
     (theo quy tắc Skill "thuong-hieu-ca-nhan": số liệu > câu mở bài > bài học > câu chủ đề)
   - veAnh: vẽ ảnh y như scripts/branded_overlay.py của Skill
   Chạy hoàn toàn trên máy, không gọi dịch vụ ngoài.
   ============================================================ */
(function (global) {
  "use strict";

  // ---------- Kho tiêu đề theo chủ đề (dùng khi khách chỉ đưa ảnh) ----------
  const CHU_DE = {
    "ai-giao-vien": {
      ten: "AI cho giáo viên",
      ds: [
        "Thầy cô soạn bài nhanh gấp 3 nhờ **AI**",
        "**5 phút** có ngay giáo án sinh động",
        "Tiết kiệm **2 giờ mỗi ngày** cùng AI",
        "Lớp học vui hơn với **trợ lý AI**",
        "Một câu lệnh, **cả buổi** nhẹ nhàng",
        "Giáo viên **biết dùng AI** sẽ đi trước",
        "Bắt đầu với AI **từ hôm nay**",
        "Để **AI** lo việc giấy tờ, thầy cô lo học trò",
      ],
    },
    "giao-duc": {
      ten: "Giáo dục",
      ds: [
        "Mỗi ngày học **một điều mới**",
        "Học sinh hứng thú khi **được tự làm**",
        "Dạy học bằng cả **trái tim**",
        "Lớp học là **ngôi nhà thứ hai**",
        "**Kiến thức** mở ra mọi cánh cửa",
        "Gieo **thói quen tốt** từ nhỏ",
        "Một tiết học hay **nhớ cả đời**",
      ],
    },
    "suc-khoe": {
      ten: "Sức khoẻ – Yến sào",
      ds: [
        "Khoẻ từ bên trong với **yến sào**",
        "**Một chén yến** cho ngày đầy năng lượng",
        "Món quà sức khoẻ **trao người thương**",
        "Chăm sóc gia đình **mỗi ngày**",
        "Yến sào nguyên chất **làm từ tâm**",
        "Bữa sáng nhẹ nhàng, **sức khoẻ** bền lâu",
      ],
    },
    "kinh-doanh": {
      ten: "Kinh doanh online",
      ds: [
        "Xây **thương hiệu cá nhân** từ hôm nay",
        "Khách tin bạn vì **sự chân thật**",
        "**1 bài đăng** mỗi ngày, đều đặn là thắng",
        "Nội dung tốt là **nhân viên giỏi nhất**",
        "Làm ít hơn nhưng **hiệu quả hơn**",
        "Bán bằng **giá trị**, không bằng giá rẻ",
      ],
    },
    "cam-hung": {
      ten: "Truyền cảm hứng",
      ds: [
        "Bắt đầu nhỏ, **đi thật xa**",
        "Hôm nay tốt hơn **hôm qua**",
        "Kiên trì là **chìa khoá**",
        "Mỗi ngày **một bước tiến**",
        "Hãy tin vào **chính mình**",
        "Thành công đến từ **thói quen nhỏ**",
      ],
    },
  };

  // Từ khoá ưu tiên tô màu khi câu không có số liệu
  const TU_KHOA = [
    "chatgpt", "gemini", "claude", "trí tuệ nhân tạo", "ai",
    "yến sào", "sức khoẻ", "sức khỏe", "thương hiệu cá nhân", "thương hiệu",
    "miễn phí", "bí quyết", "bí mật", "thu nhập", "giáo án", "học sinh",
    "giáo viên", "thầy cô", "khách hàng", "doanh thu", "tự động",
  ];
  const DON_VI = /^(phút|giờ|ngày|tuần|tháng|năm|lần|bước|cách|người|học|bài|triệu|tỷ|nghìn|ngàn|k|%|đ|đồng|giây|tiết|lớp|mẹo|công|việc)/i;
  const DUOI_LUNG = /\s+(mỗi|cho|của|và|là|được|với|để|những|các|một|thì|mà|như|từ|vào)$/i;
  const MO_DAU_THUA = /^(và|nhưng|thì|vì vậy|cho nên|thật ra|thực ra|kết quả là|tóm lại|nói chung|hôm nay|các bạn ơi|các bạn|quý thầy cô ơi|thầy cô ơi|mọi người ơi|xin chào|chào)[\s,:]+/i;
  const BAI_HOC = /(nhận ra|bài học|bí quyết|bí mật|sai lầm|đừng|hãy|cách|mẹo|điều quan trọng|chìa khoá|chìa khóa)/i;

  function demTu(s) { return s.trim().split(/\s+/).filter(Boolean).length; }

  function tachCau(text) {
    const sach = text
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/#[\p{L}\p{N}_]+/gu, " ")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, " ")
      .replace(/[“”"]/g, "");
    return sach
      .split(/(?<=[.!?…])\s+|\n+/)
      .map((s) => s.replace(/^[\s\-–•*·>]+/, "").replace(/\s+/g, " ").trim())
      .filter((s) => demTu(s) >= 3);
  }

  function rutGon(cau) {
    let s = cau.replace(/[.!?…:;,\s]+$/, "");
    for (let i = 0; i < 3; i++) s = s.replace(MO_DAU_THUA, "");
    // "Bài học lớn nhất: hãy …" → phần đắt nằm SAU dấu hai chấm
    const sauHaiCham = s.split(/:\s*/).slice(1).join(": ").trim();
    if (sauHaiCham && demTu(sauHaiCham) >= 4) s = sauHaiCham;
    if (demTu(s) > 11) {
      // thử lấy vế (ngăn bởi dấu phẩy, gạch) dài 4–10 từ, ưu tiên vế có số
      const ve = s.split(/\s*[,–—:;]\s*|\s+-\s+/).map((v) => v.trim()).filter((v) => demTu(v) >= 4 && demTu(v) <= 10);
      if (ve.length) s = ve.find((v) => /\d/.test(v)) || ve[0];
      else s = s.split(/\s+/).slice(0, 9).join(" ");
    }
    s = s.replace(/[,:;–—-]+$/, "").trim();
    // không để câu kết thúc bằng từ "lửng" (mỗi, cho, của, và…)
    for (let i = 0; i < 3; i++) s = s.replace(DUOI_LUNG, "");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // Chọn đúng MỘT cụm để tô màu → trả về chuỗi có **...**
  function ganNhan(cau) {
    const tu = cau.split(/\s+/);
    let a = -1, b = -1;
    // 1) số liệu (+ đơn vị kế tiếp)
    const iSo = tu.findIndex((w) => /\d/.test(w));
    if (iSo >= 0) {
      a = iSo; b = iSo + 1;
      if (tu[iSo + 1] && DON_VI.test(tu[iSo + 1]) && !/\d/.test(tu[iSo + 1])) b = iSo + 2;
      if (tu[b] && /^(mỗi|một)$/i.test(tu[b]) && tu[b + 1]) b += 2;
    }
    // 2) từ khoá
    if (a < 0) {
      const thuong = tu.map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}%$]/gu, ""));
      outer: for (const k of TU_KHOA) {
        const kk = k.split(" ");
        for (let i = 0; i + kk.length <= thuong.length; i++) {
          if (kk.every((x, j) => thuong[i + j] === x)) { a = i; b = i + kk.length; break outer; }
        }
      }
    }
    // 3) 2 từ cuối
    if (a < 0) { b = tu.length; a = Math.max(1, tu.length - 2); }
    if (b - a >= tu.length) a = Math.min(1, tu.length - 1); // không tô cả câu
    return [...tu.slice(0, a), "**" + tu.slice(a, b).join(" ") + "**", ...tu.slice(b)]
      .join(" ").replace(/\*\*\s+\*\*/g, " ");
  }

  /** Lọc nội dung khách đưa → danh sách gợi ý {markup, ly_do} xếp theo điểm */
  function tuNoiDung(text) {
    const cau = tachCau(text);
    const chamDiem = cau.map((c, i) => {
      let d = 0, ly = "Câu chủ đề chính";
      if (/\d/.test(c)) { d += 5; ly = "Câu có số liệu cụ thể"; }
      if (i < 2) { d += 3; if (ly === "Câu chủ đề chính") ly = "Câu mở bài (hook)"; }
      if (BAI_HOC.test(c)) { d += 2; if (ly === "Câu chủ đề chính") ly = "Câu bài học đúc rút"; }
      const n = demTu(c);
      if (n >= 4 && n <= 14) d += 1;
      if (n > 30) d -= 2;
      return { c, d, ly, i };
    });
    chamDiem.sort((x, y) => y.d - x.d || x.i - y.i);
    const daCo = new Set();
    const ra = [];
    for (const { c, ly } of chamDiem) {
      const ngan = rutGon(c);
      const khoa = ngan.toLowerCase();
      if (demTu(ngan) < 3 || daCo.has(khoa)) continue;
      daCo.add(khoa);
      ra.push({ markup: ganNhan(ngan), ly_do: ly });
    }
    return ra;
  }

  function tuChuDe(maChuDe) {
    const cd = CHU_DE[maChuDe] || CHU_DE["ai-giao-vien"];
    const ds = cd.ds.slice();
    for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ds[i], ds[j]] = [ds[j], ds[i]]; }
    return ds.map((m) => ({ markup: m, ly_do: "Gợi ý theo chủ đề: " + cd.ten }));
  }

  // ---------- VẼ ẢNH (chuyển từ branded_overlay.py) ----------
  const KHO_ANH = {
    "4:5": { w: 1080, h: 1350, dayThem: 0, ten: "Facebook" },
    "1:1": { w: 1080, h: 1080, dayThem: 0, ten: "Vuông" },
    "9:16": { w: 1080, h: 1920, dayThem: 240, ten: "TikTok/Reels" }, // chừa chỗ nút TikTok
  };
  const CO_CHU = 72, CO_CHU_MIN = 42, CO_BADGE = 28, CO_BADGE_MIN = 18;
  const LE = 64, CACH_DONG = 18;
  let FONT = "LatoBlack";

  async function napFont(url) {
    try {
      const f = new FontFace("LatoBlack", `url(${url})`);
      await f.load();
      document.fonts.add(f);
    } catch (e) {
      FONT = "Arial Black"; // dự phòng: vẫn đủ dấu tiếng Việt
    }
  }

  function phanTich(markup) {
    const ra = [];
    markup.split(/\*\*(.+?)\*\*/).forEach((p, i) => {
      if (!p) return;
      p.trim().split(/\s+/).filter(Boolean).forEach((w) => ra.push([w, i % 2 === 1]));
    });
    return ra;
  }
  const doRong = (ctx, toks) => ctx.measureText(toks.map((t) => t[0]).join(" ")).width;

  function chiaDong(ctx, toks, maxW) {
    // Lượt 1: giữ cụm tô màu liền một dòng (chịu thu chữ xuống tới 52px)
    // Lượt 2: nếu vẫn không vừa thì cho phép ngắt giữa cụm
    for (const choCat of [false, true]) {
      const coMin = choCat ? CO_CHU_MIN : 52;
      for (let s = CO_CHU; s >= coMin; s -= 2) {
        ctx.font = `${s}px ${FONT}`;
        if (doRong(ctx, toks) <= maxW) return { s, dong: [toks] };
        let tot = null;
        for (let k = 1; k < toks.length; k++) {
          if (!choCat && toks[k - 1][1] && toks[k][1]) continue;
          const w1 = doRong(ctx, toks.slice(0, k)), w2 = doRong(ctx, toks.slice(k));
          if (w1 <= maxW && w2 <= maxW) {
            const diem = Math.max(w1, w2);
            if (!tot || diem < tot[0]) tot = [diem, [toks.slice(0, k), toks.slice(k)]];
          }
        }
        if (tot) return { s, dong: tot[1] };
      }
    }
    ctx.font = `${CO_CHU_MIN}px ${FONT}`;
    const dong = []; let cur = [];
    for (const t of toks) {
      const thu = [...cur, t];
      if (doRong(ctx, thu) > maxW && cur.length) { dong.push(cur); cur = [t]; } else cur = thu;
    }
    if (cur.length) dong.push(cur);
    return { s: CO_CHU_MIN, dong };
  }

  function bo(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /** Vẽ ảnh thương hiệu lên canvas */
  function veAnh(canvas, img, markup, opt) {
    const kho = KHO_ANH[opt.kho] || KHO_ANH["4:5"];
    const W = kho.w, H = kho.h;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1) ảnh nền phủ kín (object-fit: cover)
    const sc = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const nw = img.naturalWidth * sc, nh = img.naturalHeight * sc;
    ctx.imageSmoothingQuality = "high";
    // ảnh dọc cao hơn khung: neo phần trên (giữ khuôn mặt), ảnh ngang: căn giữa
    const neoY = nh > H * 1.05 ? 0.18 : 0.5;
    ctx.drawImage(img, (W - nw) / 2, (H - nh) * neoY, nw, nh);

    // 2) lớp tối dần ở đáy (62% chiều cao, alpha tối đa 225, đường cong ^1.5)
    const gh = Math.round(H * 0.62) + kho.dayThem;
    const g = ctx.createLinearGradient(0, H - gh, 0, H);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(0,0,0,${(225 / 255) * Math.pow(i / 10, 1.5)})`);
    ctx.fillStyle = g; ctx.fillRect(0, H - gh, W, gh);

    // 3) huy hiệu
    const badge = (opt.badge || "").trim();
    let bw = 0, bh = 0, bs = CO_BADGE;
    if (badge) {
      for (bs = CO_BADGE; bs >= CO_BADGE_MIN; bs -= 2) {
        ctx.font = `${bs}px ${FONT}`;
        bw = ctx.measureText(badge).width + 44;
        if (bw <= W - 2 * LE) break;
      }
      bs = Math.max(bs, CO_BADGE_MIN);
      bh = bs + 26;
    }

    // 4) tiêu đề
    const toks = phanTich(markup || "");
    const { s, dong } = chiaDong(ctx, toks, W - 2 * LE);
    ctx.font = `${s}px ${FONT}`;
    const lineH = Math.round(s * 0.98);
    const khoi = dong.length * lineH + (dong.length - 1) * CACH_DONG;
    const dayDanh = LE + kho.dayThem + bh + (badge ? 34 : 0);
    let y = H - dayDanh - khoi;
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,.28)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 2;
    for (const d of dong) {
      let x = (W - doRong(ctx, d)) / 2;
      for (const [w, nhan] of d) {
        ctx.fillStyle = nhan ? opt.mau : "#FFFFFF";
        ctx.fillText(w, x, y);
        x += ctx.measureText(w + " ").width;
      }
      y += lineH + CACH_DONG;
    }
    ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

    if (badge) {
      const x2 = W - LE, y2 = H - LE - kho.dayThem;
      bo(ctx, x2 - bw, y2 - bh, bw, bh, bh / 2);
      ctx.fillStyle = "#FFFFFF"; ctx.fill();
      ctx.font = `${bs}px ${FONT}`;
      ctx.fillStyle = "#0F0F0F"; ctx.textBaseline = "middle";
      const tw = ctx.measureText(badge).width;
      ctx.fillText(badge, x2 - bw + (bw - tw) / 2, y2 - bh / 2 + 1);
    }
  }

  global.BoMay = { CHU_DE, KHO_ANH, tuNoiDung, tuChuDe, veAnh, napFont };
})(window);
