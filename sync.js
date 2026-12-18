/* SkripsiPM: PIN, sinkron ke server (Vercel Blob), unduh draft, PWA.
   Dimuat dari <head>; menempel ke aplikasi setelah halaman siap. */
(function () {
  const D0 = () => ({ start: "", done: {}, at: {}, extra: [], risk: {}, refs: {}, logs: [], rev: [], tm: {}, act: [], ds: [], ex: [], nt: [] });
  const st = document.createElement("style");
  st.textContent = 'html.locked body>*:not(#lk){visibility:hidden}#lk{position:fixed;inset:0;z-index:100;background:var(--bg);display:grid;place-items:center;padding:20px}#lk .lockbox{width:min(360px,100%);background:var(--sf);border:1px solid var(--bd);border-radius:20px;padding:24px;box-shadow:0 20px 50px -20px rgba(20,20,60,.35)}#lk .lb{text-align:center;font-weight:800;font-size:20px;margin-bottom:6px}#lk input{text-align:center;font-size:20px;letter-spacing:.2em}#lk .btn{width:100%}#lk p{text-align:center;min-height:1.4em}';
  document.head.appendChild(st);
  document.documentElement.classList.add("locked");
  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));

  let dirty = false, timer = null, last = "", syv = "";
  const _si = Storage.prototype.setItem;
  const sig = () => JSON.stringify(Object.assign({}, S, { updated: 0 }));
  const sy = m => { syv = m; const e = document.querySelector("#sy"); if (e) e.textContent = m; };
  const headers = k => ({ "x-app-key": k });

  async function push() {
  const k = gk();
  if (!k || !dirty) return;

  // Simpan snapshot data sebelum dikirim ke server.
  const snapshot = JSON.stringify(S);
  const snapshotSig = sig();

  try {
    const r = await fetch("/api/state", {
      method: "PUT",
      headers: {
        "x-app-key": k,
        "content-type": "application/json"
      },
      body: snapshot
    });

    if (r.status === 401) {
      showLock("PIN sudah berubah, masuk lagi");
      return;
    }

    if (!r.ok) throw new Error("HTTP " + r.status);

    // Pastikan tidak ada perubahan baru selama proses upload.
    if (sig() === snapshotSig) {
      dirty = false;
      last = snapshotSig;
      sy("Tersimpan");
    } else {
      // Ada perubahan baru, jadwalkan sinkronisasi ulang.
      dirty = true;
      sy("Ada perubahan baru, menunggu sinkronisasi…");

      clearTimeout(timer);
      timer = setTimeout(push, 1000);
    }

  } catch (e) {
    dirty = true;
    sy("Belum tersinkron");
  }
}
  async function pull() {
    const k = gk(); if (!k) return;
    try {
      const r = await fetch("/api/state", { headers: headers(k) });
      if (!r.ok) throw 0;
      const sv = (await r.json()).state;
      if (!sv) { dirty = true; await push(); return; }
      if ((sv.updated || 0) > (S.updated || 0)) {
        S = Object.assign(D0(), sv); _si.call(localStorage, K, JSON.stringify(S)); last = sig(); dirty = false; sy("Tersinkron");
      } else if ((S.updated || 0) > (sv.updated || 0)) { dirty = true; await push(); }
      else { last = sig(); sy("Tersinkron"); }
    } catch (e) { sy("Offline"); }
  }
  function mark() {
    if (sig() === last) return;
    S.updated = Date.now(); _si.call(localStorage, K, JSON.stringify(S));
    dirty = true; sy("Menunggu sinkron…");
    clearTimeout(timer); timer = setTimeout(push, 30000); // jarang menulis agar kuota Blob gratis aman
  }
  Storage.prototype.setItem = function (k, v) { _si.call(this, k, v); if (k === K && this === localStorage) mark(); };
  addEventListener("visibilitychange", () => { if (document.hidden && dirty) { clearTimeout(timer); push(); } });

  const chk = k => fetch("/api/auth", { method: "POST", headers: headers(k) }).then(r => r.status);
  const reveal = () => { document.documentElement.classList.remove("locked"); const l = document.querySelector("#lk"); if (l) l.remove(); };
  function showLock(msg) {
    document.documentElement.classList.add("locked");
    let l = document.querySelector("#lk");
    if (!l) { l = document.createElement("div"); l.id = "lk"; document.body.appendChild(l); }
    l.innerHTML = '<form class="lockbox"><div class="lb">SkripsiPM</div><p class="mu">Masukkan PIN untuk membuka</p><input id="pin" type="password" autocomplete="off" placeholder="PIN" aria-label="PIN"><button class="btn" type="submit">Buka</button><p id="pm" class="er">' + esc(msg || "") + "</p></form>";
    l.querySelector("form").onsubmit = e => { e.preventDefault(); unlock(); };
    setTimeout(() => { const p = document.querySelector("#pin"); if (p) p.focus(); }, 50);
  }
  async function unlock() {
    const v = document.querySelector("#pin").value.trim(); if (!v) return;
    const b = document.querySelector("#lk .btn"); b.disabled = true; b.textContent = "Memeriksa…";
    const fail = m => { b.disabled = false; b.textContent = "Buka"; document.querySelector("#pm").textContent = m; document.querySelector("#pin").value = ""; };
    let s; try { s = await chk(v); } catch (e) { fail("Tidak bisa terhubung ke server. Cek internet."); return; }
    if (s === 200) { sk(v); reveal(); await pull(); draw(); }
    else fail(s === 401 ? "PIN salah" : s === 429 ? "Terlalu banyak percobaan, tunggu 15 menit" : "Server belum siap (kode " + s + ")");
  }
  async function lockApp() {
    if (dirty) await push();
    sk(""); try { localStorage.removeItem(K); } catch (e) {}
    S = D0(); draw(); showLock("");
  }

  async function dlf(o) {
    try {
      const r = await fetch("/api/file?p=" + encodeURIComponent(o.fp), { headers: headers(gk()) });
      if (!r.ok) throw 0;
      const b = await r.blob(), a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = o.f; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { setm("Gagal membuka file", 1); }
  }


  /* ===== Bimbingan: tanggal = tugas utama, revisi = subtask (to-do list) ===== */
  const files = () => S.logs.concat(S.rev, S.logs.flatMap(l => l.subs || []));
  let BF = { d: "", n: "", r: "" }, BA = {}, BO = {}, UB = "";
  const fdate = x => new Date(x + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const fshort = x => new Date(x + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  const fx = l => { l.t = (l.subs || []).map(s => s.x).join("; "); };
  function norm() {
    let ch = false, n = 0;
    S.logs.forEach(l => {
      if (!l.id) { l.id = Date.now() + (n++); ch = true; }
      if (!l.subs) {
        l.subs = [];
        const t = (l.t || "").trim();
        if (t && t !== "Belum ada tindak lanjut") l.subs.push({ x: t, b: l.bab || "", dl: l.dl || "", d: l.st === "Selesai", at: "", f: l.f || "", fp: l.fp || "" });
        ch = true;
      }
    });
    if (S.rev && S.rev.length) {
      S.rev.forEach(r => S.logs.push({ id: Date.now() + (n++), d: (r.h && r.h[0] ? r.h[0][0].slice(0, 10) : iso(td())), n: "", t: r.n, f: r.f || "", tg: true, subs: [{ x: r.n, b: r.bab || "", dl: r.dl || "", d: r.st === "Selesai", at: "", f: r.f || "", fp: r.fp || "" }] }));
      S.rev = []; ch = true;
    }
    S.logs.forEach(l => { const sf = (l.subs || []).filter(x => x.f).pop(); if (sf) { l.f = sf.f; l.fp = sf.fp || l.fp || ""; l.subs.forEach(x => { delete x.f; delete x.fp; }); ch = true; } });
    if (ch) save();
  }
  const sesCard = (l, i) => {
    const subs = l.subs, n = subs.length, dn = subs.filter(s => s.d).length, a = BA[l.id] || {};
    const open = BO[l.id] ?? (n === 0 || dn < n);
    return `<details class="card ses" ${open ? "open" : ""} ontoggle="bo(${l.id},this.open)"><summary><span><b style="font-size:17px">${esc(l.d ? fdate(l.d) : "Tanpa tanggal")}</b><small class="mu" style="display:block;font-weight:500">${n ? dn + " dari " + n + " revisi selesai" : "Belum ada revisi"}</small></span><button class="ic" aria-label="Hapus bimbingan" onclick="event.preventDefault();event.stopPropagation();bnD(${i})">${I("x")}</button></summary>
${n ? bar(Math.round(dn / n * 100)) : ""}
${l.n ? `<p class="mu" style="white-space:pre-wrap"><b>Catatan pembimbing:</b> ${esc(l.n)}</p>` : ""}
${l.tg === false ? `<p><button class="ic" style="font-size:13px;padding:0" onclick="rt(${i})">${I("alert", 14)} Belum terkirim ke Telegram, kirim ulang</button></p>` : ""}
<div class="subs">${subs.map((s, j) => {
      const lt = s.dl && !s.d && new Date(s.dl + "T23:59") < new Date();
      const meta = [s.b, s.dl ? "tenggat " + fshort(s.dl) : "", s.d && s.at ? "selesai " + fshort(s.at) : ""].filter(Boolean).join(" · ");
      return `<div class="sub"><label class="task${s.d ? " ok" : ""}"><input type="checkbox" ${s.d ? "checked" : ""} onchange="bnT(${i},${j})"><span>${esc(s.x)}${meta ? `<small class="${lt ? "er" : "mu"}">${esc(meta)}${lt ? " · terlambat" : ""}</small>` : ""}</span><button class="ic" aria-label="Hapus revisi" onclick="event.preventDefault();bnX(${i},${j})">${I("x")}</button></label></div>`;
    }).join("")}</div>
<div class="addr"><input placeholder="Tambah revisi baru…" aria-label="Revisi baru" value="${esc(a.x || "")}" oninput="ba(${l.id},'x',this.value)" onkeydown="if(event.key=='Enter')bnS(${i})"><select aria-label="Bab" onchange="ba(${l.id},'b',this.value)"><option value="">Bab (opsional)</option>${BAB.map(b => `<option ${a.b === b ? "selected" : ""}>${b}</option>`).join("")}</select><input type="date" aria-label="Tenggat" value="${a.dl || ""}" onchange="ba(${l.id},'dl',this.value)"><button class="btn" style="margin:0" onclick="bnS(${i})">Tambah</button></div>
<div class="doc"><b>Dokumen hasil revisi</b>${l.f ? `<span class="chip g fi">${I("clip")}${esc(l.f)}</span>` : `<span class="mu">belum ada</span>`}<label class="up${l.f ? " s" : ""}${UB === String(i) ? " busy" : ""}">${UB === String(i) ? "Mengirim…" : l.f ? I("refresh") + " Ganti dokumen" : I("upload") + " Upload dokumen"}<input type="file" hidden accept=".pdf,.doc,.docx" onchange="bnU(${i},this.files[0])"></label></div></details>`;
  };
  const Bim2 = () => {
    norm();
    const L = S.logs.map((l, i) => ({ l, i })).sort((a, b) => String(b.l.d).localeCompare(String(a.l.d)) || b.i - a.i);
    return `<div class="card"><h2>BUAT BIMBINGAN BARU</h2><div class="split"><div><label class="field-label" for="bd">Tanggal bimbingan (judul tugas)</label><input id="bd" type="date" value="${BF.d || iso(td())}" onchange="bf('d',this.value)"><label class="field-label" for="bn">Catatan atau arahan pembimbing (opsional)</label><textarea id="bn" placeholder="Ringkasan arahan dari pembimbing" oninput="bf('n',this.value)">${esc(BF.n)}</textarea></div><div><label class="field-label" for="br">Daftar revisi (satu baris = satu revisi)</label><textarea id="br" placeholder="Contoh:&#10;Perbaiki latar belakang Bab 1&#10;Tambah referensi CBAM&#10;Rapikan tabel Bab 3" style="min-height:168px" oninput="bf('r',this.value)">${esc(BF.r)}</textarea></div></div><button class="btn" onclick="bnAdd()">Buat bimbingan</button><p id="bm" class="mu">Tiap baris revisi menjadi subtask yang bisa dicentang. Revisi tambahan bisa ditambahkan kapan saja.</p></div>${L.length ? L.map(x => sesCard(x.l, x.i)).join("") : `<p class="mu">Belum ada bimbingan.</p>`}`;
  };
  const bf = (k, v) => { BF[k] = v; }, ba = (id, k, v) => { (BA[id] = BA[id] || {})[k] = v; }, bo = (id, v) => { BO[id] = v; };
  async function bnAdd() {
    const d = BF.d || iso(td()), n = (BF.n || "").trim();
    const subs = (BF.r || "").split("\n").map(x => x.trim()).filter(Boolean).map(x => ({ x, b: "", dl: "", d: false, at: "", f: "", fp: "" }));
    if (!n && !subs.length) { setm("Isi catatan atau minimal satu revisi.", 1); return; }
    const l = { id: Date.now(), d, n, subs, f: "", tg: true }; fx(l);
    S.logs.unshift(l); BF = { d: "", n: "", r: "" }; lg("Bimbingan " + d); save(); draw();
    try { await send({ mode: "note", d, n: n || "(tanpa catatan)", t: subs.map((s, i) => (i + 1) + ". " + s.x).join("\n") || "-" }); }
    catch (e) { l.tg = false; save(); draw(); setm("Tersimpan, tapi gagal kirim ke Telegram: " + e.message, 1); }
  }
  function bnS(i) { const l = S.logs[i], a = BA[l.id] || {}, x = (a.x || "").trim(); if (!x) return; l.subs.push({ x, b: a.b || "", dl: a.dl || "", d: false, at: "", f: "", fp: "" }); BA[l.id] = {}; fx(l); lg("Revisi baru: " + x); save(); draw(); }
  function bnT(i, j) { const l = S.logs[i], s = l.subs[j]; s.d = !s.d; s.at = s.d ? iso(td()) : ""; lg((s.d ? "Revisi selesai: " : "Revisi dibuka lagi: ") + s.x); save(); draw(); }
  function bnX(i, j) { const l = S.logs[i]; lg("Hapus revisi: " + l.subs[j].x); l.subs.splice(j, 1); fx(l); save(); draw(); }
  function bnD(i) { if (!confirm("Hapus bimbingan ini beserta semua revisinya?")) return; lg("Hapus bimbingan " + S.logs[i].d); S.logs.splice(i, 1); save(); draw(); }
  async function bnU(i, f) {
    if (!f) return;
    if (f.size > MB * 1048576) { setm("Berkas " + (f.size / 1048576).toFixed(1) + " MB, melebihi batas " + MB + " MB. Kompres dulu atau pecah per bab.", 1); return; }
    const l = S.logs[i], n = l.subs.length, dn = l.subs.filter(s => s.d).length; UB = String(i); draw();
    try { const r = await send({ mode: "draft", d: l.d, n: "Hasil revisi bimbingan " + l.d + " (" + dn + "/" + n + " revisi selesai)", name: f.name }, f); l.f = f.name; l.fp = r.path || ""; lg("Upload dokumen hasil revisi: " + f.name); UB = ""; save(); draw(); }
    catch (e) { UB = ""; draw(); setm("Gagal kirim: " + e.message, 1); }
  }
  Object.assign(window, { bf, ba, bo, bnAdd, bnS, bnT, bnX, bnD, bnU });
  const st2 = document.createElement("style");
  st2.textContent = ".ses>summary{align-items:flex-start;gap:12px;margin-bottom:8px}.sub .sa{margin:-4px 0 10px 32px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.subs>.sub:first-child .task{border-top:0}.addr{display:grid;gap:8px;margin-top:12px}.addr>*{margin:0}@media(min-width:700px){.addr{grid-template-columns:2fr 1fr 1fr auto;align-items:center}}";
  document.head.appendChild(st2);

  async function boot() {
    V.bim = Bim2;
    IC.lock = '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
    window.send = async function (h, body) {
      if (location.protocol === "file:") throw new Error("halaman dibuka dari file lokal. Fitur ini hanya jalan setelah di-deploy ke Vercel");
      const r = await fetch("/api/upload", { method: "POST", headers: { "content-type": "application/octet-stream", "x-app-key": gk(), "x-mode": h.mode, "x-filename": encodeURIComponent(h.name || ""), "x-meta": encodeURIComponent(JSON.stringify({ d: h.d, n: (h.n || "").slice(0, 1500), t: (h.t || "").slice(0, 500) })) }, body: body || new Blob([]) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Gagal (" + r.status + ")");
      return j;
    };
    window.up = async function (i, f) {
      if (!f) return;
      if (f.size > MB * 1048576) { setm("Berkas " + (f.size / 1048576).toFixed(1) + " MB, melebihi batas " + MB + " MB. Kompres dulu atau pecah per bab.", 1); return; }
      const l = S.logs[i]; UP = i; draw();
      try { const j = await send({ mode: "draft", d: l.d, n: l.n, name: f.name }, f); l.f = f.name; l.fp = j.path || ""; UP = -1; lg("Upload draft: " + f.name); save(); draw(); }
      catch (e) { UP = -1; draw(); setm("Gagal kirim draft: " + e.message, 1); }
    };
    window.ru = async function (i, f) {
      if (!f) return;
      if (f.size > MB * 1048576) { setm("Berkas melebihi " + MB + " MB.", 1); return; }
      const r = S.rev[i]; UR = i; draw();
      try { const j = await send({ mode: "draft", d: iso(td()), n: "Hasil revisi " + r.bab + ": " + r.n, name: f.name }, f); r.f = f.name; r.fp = j.path || ""; (r.h = r.h || []).push([new Date().toISOString(), "Lampiran: " + f.name]); lg("Lampiran revisi " + r.bab + ": " + f.name); UR = -1; save(); draw(); }
      catch (e) { UR = -1; draw(); setm("Gagal kirim: " + e.message, 1); }
    };
    const d0 = window.draw;
    window.draw = function () {
      d0();
      const w = document.querySelector(".settings-wrap");
      if (w && !document.querySelector("#sy")) { const s = document.createElement("span"); s.id = "sy"; s.className = "mu"; s.style.cssText = "font-size:12px;margin-left:auto"; w.before(s); w.style.marginLeft = "0"; }
      sy(syv);
      const m = document.querySelector("#settings-menu");
      if (m && !m.querySelector(".lk")) { const b = document.createElement("button"); b.className = "lk"; b.innerHTML = I("lock", 18) + " Kunci aplikasi"; b.onclick = lockApp; m.appendChild(b); }
      const all = files();
      document.querySelectorAll("#app .chip.fi").forEach(c => { if (all.some(x => x.f === c.textContent.trim() && x.fp)) { c.style.cursor = "pointer"; c.title = "Klik untuk mengunduh"; } });
    };
    document.addEventListener("click", e => {
      const c = e.target.closest("#app .chip.fi"); if (!c) return;
      const o = files().filter(x => x.f === c.textContent.trim() && x.fp)[0];
      if (o) dlf(o);
    });
    draw();
    const k = gk();
    if (!k) { showLock(); return; }
    let s; try { s = await chk(k); } catch (e) { reveal(); return; } // offline: percaya data di perangkat
    if (s === 200) { reveal(); await pull(); draw(); }
    else showLock(s === 401 ? "PIN sudah berubah, masuk lagi" : s === 429 ? "Terlalu banyak percobaan, tunggu sebentar" : "Server belum siap (kode " + s + ")");
  }
  addEventListener("DOMContentLoaded", () => { boot().catch(() => showLock("Terjadi kesalahan, coba muat ulang")); });
})();
