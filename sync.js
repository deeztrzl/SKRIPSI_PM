/* SkripsiPM: PIN, sinkron ke server (Vercel Blob), unduh draft, PWA.
   Dimuat dari <head>; menempel ke aplikasi setelah halaman siap.
   Catatan: UI Bimbingan sekarang sepenuhnya dari index.html (Bim). Revisi = tm[id].sub. */
(function () {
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
        headers: { "x-app-key": k, "content-type": "application/json" },
        body: snapshot
      });

      if (r.status === 401) { showLock("PIN sudah berubah, masuk lagi"); return; }
      if (!r.ok) throw new Error("HTTP " + r.status);

      // Pastikan tidak ada perubahan baru selama proses upload.
      if (sig() === snapshotSig) {
        dirty = false;
        last = snapshotSig;
        sy("Tersimpan");
      } else {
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

  /* Normalisasi data dari server dengan fungsi yang sama dengan index.html */
  function adopt(sv) {
    S = normState(sv);
    const ch = fixLogs();
    syncLogsInit();
    (S.rev || []).forEach(syncRev);
    _si.call(localStorage, K, JSON.stringify(S));
    last = sig();
    return ch;
  }

  async function pull() {
    const k = gk(); if (!k) return;
    try {
      const r = await fetch("/api/state", { headers: headers(k) });
      if (!r.ok) throw 0;
      const sv = (await r.json()).state;
      if (!sv) { dirty = true; await push(); return; }
      if ((sv.updated || 0) > (S.updated || 0)) {
        const ch = adopt(sv);
        dirty = !!ch;
        sy("Tersinkron");
        if (ch) { clearTimeout(timer); timer = setTimeout(push, 3000); }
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
    S = emptyState(); draw(); showLock("");
  }

  async function dlf(o) {
    try {
      const r = await fetch("/api/file?p=" + encodeURIComponent(o.fp), { headers: headers(gk()) });
      if (!r.ok) throw 0;
      const b = await r.blob(), a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = o.f; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { setm("Gagal membuka file", 1); }
  }

  const files = () => S.logs.concat(S.rev);

  async function boot() {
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
