const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();

app.use(express.json());
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type");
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

app.listen(3000, () => {
  console.log("Server jalan di http://localhost:3000");
});