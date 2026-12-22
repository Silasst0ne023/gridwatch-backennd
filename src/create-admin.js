require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./db");

(async () => {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
      throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters in .env.");
    }
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await db.query(
      `INSERT INTO users (name,email,password_hash,area,backup_setup,role)
       VALUES ($1,$2,$3,'Accra','None','admin')
       ON CONFLICT (email) DO UPDATE SET name=EXCLUDED.name, password_hash=EXCLUDED.password_hash, role='admin'`,
      [ADMIN_NAME, ADMIN_EMAIL.toLowerCase(), hash]
    );
    const admin = await db.query("SELECT id FROM users WHERE email=$1", [ADMIN_EMAIL.toLowerCase()]);
    const starterTips = [
      ["Protect sensitive electronics", "Safety", "Use a suitable surge protector for computers, televisions and other sensitive electronics. Unplug equipment when there are signs of a severe electrical storm."],
      ["Avoid overloading sockets", "Safety", "Do not connect too many high-power appliances to one extension. Check that cables and plugs are in good condition."],
      ["Use backup power carefully", "Backup power", "Follow the manufacturer's instructions for inverters and generators. Keep fuel-powered generators outdoors, away from doors and windows."],
      ["Make the most of daylight", "Energy saving", "Where practical, schedule reading, study and other tasks that need good lighting during daylight hours."],
      ["Care for rechargeable batteries", "Backup power", "Use the correct charger and avoid exposing batteries to excessive heat. Follow the care guidance supplied with your device."],
      ["Switch off unused appliances", "Energy saving", "Turn off lights and appliances when they are not needed. This can reduce unnecessary electricity use."]
    ];
    for (const tip of starterTips) await db.query(`INSERT INTO tips(author_id,title,topic,body)
      SELECT $1,$2,$3,$4 WHERE NOT EXISTS (SELECT 1 FROM tips WHERE title=$2)`, [admin.rows[0].id, ...tip]);
    console.log(`Admin account ready for ${ADMIN_EMAIL}; starter advisories checked.`);
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  } finally { await db.pool.end(); }
})();
