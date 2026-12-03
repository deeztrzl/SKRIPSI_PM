const { guard } = require("./_guard");

module.exports = async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  if (!(await guard(req, res))) return;
  const p = String(req.query.p || "");
  if (!p.startsWith("skripsipm/drafts/") || p.includes("..")) return res.status(400).json({ error: "Path tidak valid" });
  try {
    const { get } = await import("@vercel/blob");
    const r = await get(p, { access: "private" });
    if (!r || r.statusCode !== 200) return res.status(404).json({ error: "File tidak ditemukan" });
    const buf = Buffer.from(await new Response(r.stream).arrayBuffer());
    res.setHeader("Content-Type", r.blob.contentType || "application/octet-stream");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.status(200).send(buf);
  } catch (e) {
    return res.status(500).json({ error: "Storage error" });
  }
};
