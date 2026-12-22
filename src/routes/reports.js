const router = require("express").Router();
const db = require("../db");
const { authenticate } = require("../middleware/auth");

router.get("/", async (req, res, next) => {
  try {
    const { area = "", status = "", limit = "100", recency = "" } = req.query;
    const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 200);
    const result = await db.query(
      `SELECT r.id, r.area, r.status, r.notes, r.created_at, r.verified,
              u.name AS author, COUNT(c.id)::int AS confirmations,
              BOOL_OR(c.user_id = $3) AS confirmed_by_me
       FROM reports r JOIN users u ON u.id = r.user_id
       LEFT JOIN report_confirmations c ON c.report_id = r.id
       WHERE ($1 = '' OR r.area ILIKE '%' || $1 || '%')
         AND ($2 = '' OR r.status = $2)
         AND ($5 = '' OR r.created_at >= NOW() - CASE $5 WHEN '24h' THEN INTERVAL '24 hours' WHEN '7d' THEN INTERVAL '7 days' WHEN '30d' THEN INTERVAL '30 days' ELSE INTERVAL '100 years' END)
       GROUP BY r.id, u.name
       ORDER BY r.created_at DESC LIMIT $4`,
      [area, status, req.user?.id || null, safeLimit, ["24h", "7d", "30d"].includes(recency) ? recency : ""]
    );
    res.json({ reports: result.rows });
  } catch (err) { next(err); }
});

router.get("/area-summary", async (req, res, next) => {
  try {
    const area = String(req.query.area || "").trim();
    if (!area) return res.status(400).json({ error: "An area is required." });
    const result = await db.query(`SELECT status, COUNT(*)::int AS reports, MAX(created_at) AS latest_report
      FROM reports WHERE area ILIKE $1 AND created_at > NOW() - INTERVAL '7 days'
      GROUP BY status ORDER BY latest_report DESC`, [`%${area}%`]);
    res.json({ area, period: "7 days", summary: result.rows });
  } catch (err) { next(err); }
});

router.post("/", authenticate, async (req, res, next) => {
  try {
    const { area, status, notes = "" } = req.body;
    if (!area?.trim() || !["Power On", "Outage", "Low Voltage"].includes(status)) {
      return res.status(400).json({ error: "A neighbourhood and valid power status are required." });
    }
    const result = await db.query(
      `INSERT INTO reports (user_id, area, status, notes)
       VALUES ($1,$2,$3,$4)
       RETURNING id, area, status, notes, created_at, verified`,
      [req.user.id, area.trim(), status, notes.trim()]
    );
    res.status(201).json({ report: { ...result.rows[0], author: req.user.name, confirmations: 0 } });
  } catch (err) { next(err); }
});

router.post("/:id/confirm", authenticate, async (req, res, next) => {
  try {
    const reportId = Number(req.params.id);
    if (!Number.isInteger(reportId)) return res.status(400).json({ error: "Invalid report ID." });
    const result = await db.query(
      `INSERT INTO report_confirmations (report_id, user_id)
       SELECT id, $2 FROM reports WHERE id=$1
       ON CONFLICT (report_id, user_id) DO NOTHING
       RETURNING report_id`,
      [reportId, req.user.id]
    );
    const exists = await db.query("SELECT id FROM reports WHERE id=$1", [reportId]);
    if (!exists.rowCount) return res.status(404).json({ error: "Report not found." });
    res.json({ confirmed: true, added: result.rowCount === 1 });
  } catch (err) { next(err); }
});

module.exports = router;
