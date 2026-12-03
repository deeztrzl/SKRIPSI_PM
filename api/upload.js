const { guard } = require("./_guard");
const esc = s => String(s || "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { TELEGRAM_BOT_TOKEN: tk, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!tk || !chat) return res.status(500).json({ error: "Environment variable Telegram belum diatur di Vercel" });
  if (!(await guard(req, res))) return;

  let m = {};
  try { m = JSON.parse(decodeURIComponent(req.headers["x-meta"] || "%7B%7D")); } catch {}
  const name = decodeURIComponent(req.headers["x-filename"] || "") || "draft";
  const file = Buffer.isBuffer(req.body) && req.body.length ? req.body : null;
  const mode = req.headers["x-mode"] || "note";
  if (mode === "draft" && !file) return res.status(400).json({ error: "File kosong" });
  const api = method => `https://api.telegram.org/bot${tk}/${method}`;

  try {
    if (mode !== "draft") {
      const text = `📝 <b>Catatan bimbingan</b> (${esc(m.d)})\n\n${esc(m.n)}\n\n<b>Tindak lanjut:</b> ${esc(m.t)}`;
      const a = await fetch(api("sendMessage"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: chat, text, parse_mode: "HTML" }),
      });
      const aj = await a.json();
      if (!aj.ok) return res.status(502).json({ error: "Telegram: " + aj.description });
    }

    let path = null;
    if (file) {
      // 1) simpan ke Vercel Blob (privat). Kalau gagal, Telegram tetap jalan.
      try {
        const { put } = await import("@vercel/blob");
        const safe = name.replace(/[^\w.\-]+/g, "_").slice(0, 80);
        const b = await put(`skripsipm/drafts/${Date.now()}-${safe}`, file, { access: "private", addRandomSuffix: false });
        path = b.pathname;
      } catch (e) { path = null; }

      // 2) kirim ke Telegram sebagai arsip
      const fd = new FormData();
      fd.append("chat_id", chat);
      fd.append("caption", `📎 Draft setelah bimbingan ${m.d || ""}\n${String(m.n || "").slice(0, 200)}`);
      fd.append("document", new Blob([file]), name);
      const t = await fetch(api("sendDocument"), { method: "POST", body: fd });
      const tj = await t.json();
      if (!tj.ok) return res.status(502).json({ error: "Telegram: " + tj.description });
    }
    return res.status(200).json({ ok: true, path });
  } catch (e) {
    return res.status(500).json({ error: "Server error" });
  }
};
