const bcrypt = require("bcryptjs");
const pool = require("./db");

async function main() {
  const [username, password] = process.argv.slice(2);
  if (!username || !password) {
    console.log("Cara pakai: node --env-file=.env buat-admin.js username sandi");
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    "INSERT INTO admin (username, password_hash) VALUES (?, ?)",
    [username, hash]
  );
  console.log("Admin dibuat:", username);
  process.exit(0);
}

main().catch(e => { console.error(e.message); process.exit(1); });  