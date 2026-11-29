/* Studio Ảnh Thương Hiệu — điều khiển giao diện */
(function () {
  "use strict";

  // Mở khoá 2–4 ảnh (gói Pro). Đổi thành true khi anh Phong muốn mở cho khách.
  const MO_KHOA_PRO = false;

  const $ = (s) => document.querySelector(s);
  const MAU = ["#8FD8FF", "#FFD43B", "#D8FF3D", "#FF7A59", "#FF5C8A", "#FFFFFF"];
  const KHO = [["4:5", "Facebook"], ["1:1", "Vuông"], ["9:16", "TikTok"]];
  const LUU = "studio-anh-thuong-hieu";

  const st = {
    img: null, tenTep: "", chuDe: "ai-giao-vien", mau: MAU[0], kho: "4:5", soLuong: 1,
    badge: "", the: [], // mỗi thẻ: {canvas, ta, goiY[], viTri, why}
  };

  // ---------- nhớ cài đặt thương hiệu (chỉ trên máy người xem) ----------
  try {
    const c = JSON.parse(localStorage.getItem(LUU) || "{}");
    Object.assign(st, { badge: c.badge || "", mau: c.mau || st.mau, kho: c.kho || st.kho, chuDe: c.chuDe || st.chuDe });
  } catch (e) {}
  function luu() {
    try { localStorage.setItem(LUU, JSON.stringify({ badge: st.badge, mau: st.mau, kho: st.kho, chuDe: st.chuDe })); } catch (e) {}
  }

  function bao(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(bao._h); bao._h = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // ---------- dựng các nút chọn ----------
  function radio(el, items, giaTri, onPick) {
    el.innerHTML = "";
    items.forEach((it) => {
      const b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "radio");
      b.className = it.cls || "";
      b.innerHTML = it.html; b.dataset.v = it.v;
      if (it.style) b.style.cssText = it.style;
      if (it.title) b.title = it.title;
      b.setAttribute("aria-checked", String(it.v === giaTri));
      b.onclick = () => {
        if (onPick(it.v) === false) return;
        el.querySelectorAll("[role=radio]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      };
      el.appendChild(b);
    });
  }

  radio($("#themes"), Object.entries(BoMay.CHU_DE).map(([v, c]) => ({ v, html: c.ten, cls: "chip" })), st.chuDe,
    (v) => { st.chuDe = v; luu(); });

  function dungMau() {
    radio($("#swatches"), MAU.map((m) => ({ v: m, html: "", cls: "sw", style: `background:${m}`, title: m })), st.mau,
      (v) => { st.mau = v; luu(); veLai(); });
    const tuy = document.createElement("label");
    tuy.className = "sw sw-custom"; tuy.title = "Chọn màu khác";
    tuy.innerHTML = `<input type="color" value="${st.mau}" aria-label="Chọn màu khác">`;
    tuy.querySelector("input").oninput = (e) => {
      st.mau = e.target.value; luu();
      $("#swatches").querySelectorAll("[role=radio]").forEach((x) => x.setAttribute("aria-checked", "false"));
      veLai();
    };
    $("#swatches").appendChild(tuy);
  }
  dungMau();

  radio($("#formats"), KHO.map(([v, t]) => ({ v, html: `${v}<small>${t}</small>` })), st.kho,
    (v) => { st.kho = v; luu(); veLai(); });

  radio($("#qty"), [1, 2, 3, 4].map((n) => ({
    v: String(n),
    html: n === 1 || MO_KHOA_PRO ? `${n} ảnh` : `${n} ảnh <span class="pro">PRO</span>`,
    cls: n === 1 || MO_KHOA_PRO ? "" : "locked",
  })), "1", (v) => {
    if (v !== "1" && !MO_KHOA_PRO) { bao("Tạo " + v + " ảnh một lần thuộc gói PRO — sắp mở. Hiện bản thường tạo 1 ảnh/lượt."); return false; }
    st.soLuong = +v;
  });

  const oBadge = $("#badge");
  oBadge.value = st.badge;
  oBadge.oninput = () => { st.badge = oBadge.value; luu(); veLai(); };

  const oNoiDung = $("#content");
  function capNhatGoiY() {
    const co = oNoiDung.value.trim().length > 0;
    $("#contentHint").textContent = co ? "✓ AI sẽ lọc nội dung của bạn để chọn câu đắt nhất" : "Để trống → AI gợi ý theo chủ đề";
    $("#contentHint").classList.toggle("on", co);
    $("#themes").classList.toggle("dim", co);
  }
  oNoiDung.oninput = capNhatGoiY; capNhatGoiY();

  // ---------- nhận ảnh ----------
  const drop = $("#drop"), input = $("#fileInput");
  input.onchange = () => input.files[0] && napAnh(input.files[0]);
  ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => { const f = e.dataTransfer.files[0]; if (f) napAnh(f); });

  function napAnh(file) {
    if (!file.type.startsWith("image/")) { bao("Tệp này không phải ảnh. Hãy chọn JPG, PNG hoặc WEBP."); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      st.img = img; st.tenTep = file.name || "anh.jpg";
      $("#thumb").src = url;
      $("#fileName").textContent = st.tenTep;
      $("#fileSize").textContent = `${img.naturalWidth}×${img.naturalHeight} · ${(file.size / 1024 / 1024).toFixed(1)} MB`;
      $("#dropEmpty").hidden = true; $("#dropFilled").hidden = false;
      if (st.the.length) veLai();
      bao("Đã nhận ảnh. Bấm “Tạo ảnh thương hiệu” để bắt đầu.");
    };
    img.onerror = () => bao("Không đọc được ảnh này, anh/chị thử ảnh khác nhé.");
    img.src = url;
  }

  $("#btnSample").onclick = async () => {
    try {
      const r = await fetch("mau/anh-mau.jpg");
      const b = await r.blob();
      napAnh(new File([b], "anh-mau.jpg", { type: "image/jpeg" }));
    } catch (e) { bao("Chưa mở được ảnh mẫu."); }
  };

  // ---------- AI Gemini (bài 6.4): gọi hàm máy chủ /api/goi-y; lỗi/không có key → [] để dùng cách lọc cũ ----------
  async function hoiAI(noiDung) {
    try {
      const r = await fetch("/api/goi-y", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noiDung, chuDe: BoMay.CHU_DE[st.chuDe].ten }),
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) return [];
      const j = await r.json();
      return Array.isArray(j.goiY) ? j.goiY.filter((g) => g && g.markup) : [];
    } catch (e) { return []; }
  }

  // ---------- tạo ảnh ----------
  $("#btnCreate").onclick = async () => {
    if (!st.img) { bao("Bước 1: tải ảnh của bạn lên trước nhé."); drop.focus(); return; }
    const nd = oNoiDung.value.trim();
    let goiY = nd ? BoMay.tuNoiDung(nd) : BoMay.tuChuDe(st.chuDe);
    if (nd && !goiY.length) { bao("Nội dung quá ngắn để lọc — AI dùng gợi ý theo chủ đề."); goiY = BoMay.tuChuDe(st.chuDe); }

    const nut = $("#btnCreate"); nut.disabled = true;
    $("#emptyState").hidden = true; $("#loading").hidden = false; $("#results").innerHTML = "";
    $("#loadingText").textContent = nd ? "AI đang đọc nội dung và chọn câu đắt nhất…" : "AI đang chọn tiêu đề hợp với ảnh…";
    const [ai] = await Promise.all([hoiAI(nd), new Promise((r) => setTimeout(r, 650))]);
    if (ai.length) goiY = ai.concat(goiY); // có Gemini: câu AI lên trước, câu lọc cũ vẫn giữ để "Gợi ý khác"
    $("#loading").hidden = true; nut.disabled = false;

    st.the = [];
    const n = Math.min(st.soLuong, Math.max(1, goiY.length));
    $("#results").classList.toggle("one", n === 1);
    for (let i = 0; i < n; i++) taoThe(goiY, i);
    $("#btnDownloadAll").hidden = n < 2;
    $("#toast").classList.remove("show");
    if (innerWidth < 900) $(".stage").scrollIntoView({ behavior: "smooth" }); // điện thoại: cuộn tới ảnh
    $("#stageSub").innerHTML = nd
      ? `AI đã lọc <b>${goiY.length}</b> câu từ nội dung của bạn. Sửa chữ nếu muốn, rồi tải về.`
      : `Gợi ý theo chủ đề <b>${BoMay.CHU_DE[st.chuDe].ten}</b>. Bấm “Gợi ý khác” để đổi câu.`;
  };

  function taoThe(goiY, viTri) {
    const node = $("#cardTpl").content.firstElementChild.cloneNode(true);
    const the = { canvas: node.querySelector("canvas"), ta: node.querySelector(".headline"), why: node.querySelector(".why"), goiY, viTri };
    const dat = () => {
      const g = goiY[the.viTri % goiY.length];
      the.ta.value = g.markup;
      the.why.textContent = "✦ " + g.ly_do;
      ve(the);
    };
    let h;
    the.ta.oninput = () => { clearTimeout(h); h = setTimeout(() => { the.why.textContent = "✎ Bạn đã sửa tiêu đề"; ve(the); }, 150); };
    node.querySelector(".btn-next").onclick = () => {
      if (goiY.length < 2) { bao("Nội dung chỉ có 1 câu phù hợp — anh/chị sửa trực tiếp ô tiêu đề nhé."); return; }
      the.viTri += st.soLuong > 1 ? st.soLuong : 1; dat();
    };
    node.querySelector(".btn-dl").onclick = () => taiVe(the, st.the.indexOf(the) + 1);
    $("#results").appendChild(node);
    st.the.push(the);
    dat();
  }

  function ve(the) {
    if (!st.img) return;
    BoMay.veAnh(the.canvas, st.img, the.ta.value, { badge: st.badge, mau: st.mau, kho: st.kho });
  }
  function veLai() { st.the.forEach(ve); }

  function taiVe(the, so) {
    the.canvas.toBlob((b) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `anh-thuong-hieu-${st.kho.replace(":", "x")}-${so}.jpg`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      bao("Đã tải ảnh về máy ✓");
      if (window.moiVaoNhom) window.moiVaoNhom();
      if (window.hienGopY) window.hienGopY();
    }, "image/jpeg", 0.95);
  }
  $("#btnDownloadAll").onclick = () => st.the.forEach((t, i) => setTimeout(() => taiVe(t, i + 1), i * 400));

  BoMay.napFont("fonts/Lato-Black.ttf").then(veLai);

  // dùng khi kiểm thử
  window.studio = { st, napAnh };
})();
