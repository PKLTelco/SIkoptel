const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();

app.use(express.json());

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.static(path.join(__dirname, "public")));

function normalisasi(teks) {
  return teks
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function jarak(a, b) {
  const dp = [];
  for (let i = 0; i <= a.length; i++) dp[i] = [i];
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const biaya = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + biaya);
    }
  }
  return dp[a.length][b.length];
}

function cocok(pesanKata, kunci) {
  return normalisasi(kunci).split(" ").every(k =>
    pesanKata.some(p => p === k || (k.length >= 4 && jarak(p, k) <= 1))
  );
}

app.get("/api/halo", (req, res) => {
  res.json({ pesan: "Server chatbot berjalan" });
});

app.post("/api/chat", (req, res) => {
  const pesanKata = normalisasi(req.body.pesan || "").split(" ");
  const faq = JSON.parse(fs.readFileSync(path.join(__dirname, "faq.json"), "utf8"));
  
  let jawaban = "Maaf, saya tidak mengerti pertanyaan Anda.";

  for (const item of faq) {
    if (item.kata.some(kunci => cocok(pesanKata, kunci))) {
        jawaban = item.jawaban;
        break;
    }
}

res.json ({ jawaban: jawaban });
});

const crypto = require("crypto");
const tokens = new Set();

function bacaFaq() {
  return JSON.parse(fs.readFileSync(path.join(__dirname, "faq.json"), "utf-8"));
}
function simpanFaq(data) {
  fs.writeFileSync(path.join(__dirname, "faq.json"), JSON.stringify(data, null, 2));
}

function cekLogin(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!tokens.has(token)) return res.status(401).json({ error: "Belum login" });
  next();
}

app.post("/api/admin/login", (req, res) => {
  const { username, password } = req.body;
  if (username === process.env.ADMIN_USER && password === process.env.ADMIN_PASS) {
    const token = crypto.randomBytes(24).toString("hex");
    tokens.add(token);
    return res.json({ token: token });
  }
  res.status(401).json({ error: "Username atau kata sandi salah" });
});

app.get("/api/admin/faq", cekLogin, (req, res) => {
  res.json(bacaFaq().map((item, i) => ({ id: i, ...item })));
});

app.post("/api/admin/faq", cekLogin, (req, res) => {
  const { kata, jawaban } = req.body;
  if (!Array.isArray(kata) || !jawaban) {
    return res.status(400).json({ error: "kata (daftar) dan jawaban wajib diisi" });
  }
  const faq = bacaFaq();
  faq.push({ kata, jawaban });
  simpanFaq(faq);
  res.status(201).json({ id: faq.length - 1, kata, jawaban });
});

app.put("/api/admin/faq/:id", cekLogin, (req, res) => {
  const faq = bacaFaq();
  const id = Number(req.params.id);
  if (!faq[id]) return res.status(404).json({ error: "Tidak ditemukan" });
  faq[id] = { kata: req.body.kata, jawaban: req.body.jawaban };
  simpanFaq(faq);
  res.json({ id, ...faq[id] });
});

app.delete("/api/admin/faq/:id", cekLogin, (req, res) => {
  const faq = bacaFaq();
  const id = Number(req.params.id);
  if (!faq[id]) return res.status(404).json({ error: "Tidak ditemukan" });
  faq.splice(id, 1);
  simpanFaq(faq);
  res.json({ pesan: "Berhasil dihapus" });
});

app.listen(3000, () => {
  console.log("Server jalan di http://localhost:3000");
});