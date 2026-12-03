const crypto = require("crypto");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const pw = process.env.APP_PASSWORD;
  if (!pw) return res.status(500).json({ error: "APP_PASSWORD belum diatur" });
  const a = Buffer.from(String(req.headers["x-app-key"] || "")), b = Buffer.from(pw);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) {
    await new Promise(r => setTimeout(r, 800)); // memperlambat tebak-tebakan PIN
    return res.status(401).json({ error: "PIN salah" });
  }
  return res.status(200).json({ ok: true });
};
