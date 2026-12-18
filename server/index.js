const express = require("express");
const path = require("path");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const pool = require("./db");
const app = express();
const tokens = new Set();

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

app.post("/api/chat", async (req, res) => {
  try {
    const pesanKata = normalisasi(req.body.pesan || "").split(" ");
    const [baris] = await pool.query("SELECT kata, jawaban FROM faq");

    let jawaban = "Maaf, saya belum mengerti pertanyaan itu. Coba tanyakan dengan kata lain.";

    for (const item of baris) {
      const daftarKata = item.kata.split(",").map(k => k.trim());
      if (daftarKata.some(kunci => cocok(pesanKata, kunci))) {
        jawaban = item.jawaban;
        break;
      }
    }
    res.json({ jawaban: jawaban });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

function cekLogin(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!tokens.has(token)) return res.status(401).json({ error: "Belum login" });
  next();
}

app.post("/api/admin/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const [baris] = await pool.query(
      "SELECT password_hash FROM admin WHERE username = ?", [username || ""]
    );
    const sah = baris.length > 0 &&
      await bcrypt.compare(password || "", baris[0].password_hash);
    if (!sah) return res.status(401).json({ error: "Username atau kata sandi salah" });

    const token = crypto.randomBytes(24).toString("hex");
    tokens.add(token);
    res.json({ token: token });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

app.get("/api/admin/faq", cekLogin, async (req, res) => {
  try {
    const [baris] = await pool.query("SELECT id, kata, jawaban FROM faq ORDER BY id");
    res.json(baris.map(b => ({
      id: b.id,
      kata: b.kata.split(",").map(k => k.trim()),
      jawaban: b.jawaban
    })));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

app.post("/api/admin/faq", cekLogin, async (req, res) => {
  try {
    const { kata, jawaban } = req.body;
    if (!Array.isArray(kata) || !jawaban) {
      return res.status(400).json({ error: "kata (daftar) dan jawaban wajib diisi" });
    }
    const [hasil] = await pool.query(
      "INSERT INTO faq (kata, jawaban) VALUES (?, ?)", [kata.join(", "), jawaban]
    );
    res.status(201).json({ id: hasil.insertId, kata, jawaban });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

app.put("/api/admin/faq/:id", cekLogin, async (req, res) => {
  try {
    const { kata, jawaban } = req.body;
    if (!Array.isArray(kata) || !jawaban) {
      return res.status(400).json({ error: "kata (daftar) dan jawaban wajib diisi" });
    }
    const [hasil] = await pool.query(
      "UPDATE faq SET kata = ?, jawaban = ? WHERE id = ?",
      [kata.join(", "), jawaban, req.params.id]
    );
    if (hasil.affectedRows === 0) return res.status(404).json({ error: "Tidak ditemukan" });
    res.json({ id: Number(req.params.id), kata, jawaban });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

app.delete("/api/admin/faq/:id", cekLogin, async (req, res) => {
  try {
    const [hasil] = await pool.query("DELETE FROM faq WHERE id = ?", [req.params.id]);
    if (hasil.affectedRows === 0) return res.status(404).json({ error: "Tidak ditemukan" });
    res.json({ pesan: "Berhasil dihapus" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

app.listen(3000, () => {
  console.log("Server jalan di http://localhost:3000");
});