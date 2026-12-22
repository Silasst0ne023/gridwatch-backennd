const router = require("express").Router();
const db = require("../db");
const { authenticate, requireAdmin } = require("../middleware/auth");

router.use(authenticate, requireAdmin);

router.get("/summary", async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT
        (SELECT COUNT(*)::int FROM reports) AS total_reports,
        (SELECT COUNT(*)::int FROM users) AS registered_users,
        (SELECT COUNT(*)::int FROM reports WHERE verified=false) AS pending_reports,
        (SELECT COUNT(DISTINCT area)::int FROM reports
          WHERE status='Outage' AND created_at > NOW() - INTERVAL '24 hours') AS active_outage_areas
    `);
    res.json({ summary: result.rows[0] });
  } catch (err) { next(err); }
});

router.patch("/reports/:id/verify", async (req, res, next) => {
  try {
    const result = await db.query(
      "UPDATE reports SET verified=true WHERE id=$1 RETURNING id, verified",
      [Number(req.params.id)]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Report not found." });
    res.json({ report: result.rows[0] });
  } catch (err) { next(err); }
});

router.delete("/reports/:id", async (req, res, next) => {
  try {
    const result = await db.query("DELETE FROM reports WHERE id=$1 RETURNING id", [Number(req.params.id)]);
    if (!result.rowCount) return res.status(404).json({ error: "Report not found." });
    res.json({ message: "Report removed." });
  } catch (err) { next(err); }
});

module.exports = router;
