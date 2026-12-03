const crypto = require("crypto");
const fails = {}; // penghitung percobaan salah (best effort, per instance server)

const same = (a, b) => {
  a = Buffer.from(String(a || "")); b = Buffer.from(String(b));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

async function guard(req, res) {
  const pw = process.env.APP_PASSWORD;
  if (!pw) { res.status(500).json({ error: "APP_PASSWORD belum diatur di Vercel" }); return false; }
  const ip = String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim();
  const f = fails[ip] || { n: 0, t: 0 };
  const fresh = Date.now() - f.t > 15 * 60 * 1000;
  if (!fresh && f.n >= 8) { res.status(429).json({ error: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." }); return false; }
  if (same(req.headers["x-app-key"], pw)) { delete fails[ip]; return true; }
  fails[ip] = { n: (fresh ? 0 : f.n) + 1, t: Date.now() };
  await new Promise(r => setTimeout(r, 800));
  res.status(401).json({ error: "PIN salah" });
  return false;
}
module.exports = { guard };
