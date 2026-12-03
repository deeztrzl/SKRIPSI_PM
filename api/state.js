const { guard } = require("./_guard");
const P = "skripsipm/state.json";

module.exports = async (req, res) => {
  if (!["GET", "PUT"].includes(req.method)) return res.status(405).json({ error: "Method not allowed" });
  if (!(await guard(req, res))) return;
  const { put, get } = await import("@vercel/blob");
  try {
    if (req.method === "GET") {
      const r = await get(P, { access: "private", useCache: false });
      if (!r || r.statusCode !== 200) return res.status(200).json({ state: null });
      const txt = await new Response(r.stream).text();
      return res.status(200).json({ state: JSON.parse(txt) });
    }
    const body = JSON.stringify(req.body || {});
    if (body.length > 900000) return res.status(413).json({ error: "Data terlalu besar" });
    await put(P, body, { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json" });
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: "Storage error" });
  }
};
