(function () {
  const API = "http://localhost:3000/api/chat";

   const wadah = document.createElement("div");
  document.body.appendChild(wadah);
  const root = wadah.attachShadow({ mode: "open" });

   root.innerHTML = `
    <style>
      .tombol { position: fixed; bottom: 20px; right: 20px; width: 56px; height: 56px;
        border-radius: 50%; border: none; background: #d62828; color: #fff;
        font-size: 24px; cursor: pointer; z-index: 999999; }
      .kotak { position: fixed; bottom: 90px; right: 20px; width: 320px; height: 420px;
        background: #fff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,.25);
        display: none; flex-direction: column; overflow: hidden;
        font-family: Arial, sans-serif; z-index: 999999; }
      .kotak.buka { display: flex; }
      .judul { background: #d62828; color: #fff; padding: 12px; font-weight: bold;
        display: flex; justify-content: space-between; }
      .tutup { cursor: pointer; }
      .pesan { flex: 1; padding: 10px; overflow-y: auto; }
      .gelembung { margin: 6px 0; padding: 8px 10px; border-radius: 10px;
        max-width: 80%; font-size: 14px; }
      .bot { background: #eee; }
      .saya { background: #d62828; color: #fff; margin-left: auto; }
      .isian { display: flex; border-top: 1px solid #ddd; }
      .isian input { flex: 1; border: none; padding: 12px; font-size: 14px; outline: none; }
      .isian button { border: none; background: none; color: #d62828;
        font-weight: bold; padding: 0 14px; cursor: pointer; }
      @media (max-width: 600px) {
        .kotak { right: 0; bottom: 0; width: 100%; height: 100%; border-radius: 0; }
      }
    </style>
    <button class="tombol">💬</button>
    <div class="kotak">
      <div class="judul"><span>Chat Telco</span><span class="tutup">✕</span></div>
      <div class="pesan"></div>
      <div class="isian">
        <input type="text" placeholder="Ketik pesan..." />
        <button>Kirim</button>
      </div>
    </div>
  `;

    const tombol = root.querySelector(".tombol");
  const kotak = root.querySelector(".kotak");
  const tutup = root.querySelector(".tutup");
  const pesan = root.querySelector(".pesan");
  const input = root.querySelector("input");
    const kirimBtn = root.querySelector(".isian button");

    function tambah(teks, kelas) {
    const d = document.createElement("div");
    d.className = "gelembung " + kelas;
    d.textContent = teks;
    pesan.appendChild(d);
    pesan.scrollTop = pesan.scrollHeight;
  }

   async function kirim() {
    const teks = input.value.trim();
    if (!teks) return;
    tambah(teks, "saya");
    input.value = "";
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pesan: teks })
      });
      const data = await res.json();
      tambah(data.jawaban, "bot");
    } catch (e) {
      tambah("Maaf, server sedang tidak bisa dihubungi.", "bot");
    }
  }

    tombol.addEventListener("click", () => kotak.classList.toggle("buka"));
  tutup.addEventListener("click", () => kotak.classList.remove("buka"));
  kirimBtn.addEventListener("click", kirim);
  input.addEventListener("keydown", e => { if (e.key === "Enter") kirim(); });

  tambah("Halo! Ada yang bisa kami bantu?", "bot");
})();