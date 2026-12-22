const router = require("express").Router();
const db = require("../db");
const { authenticate } = require("../middleware/auth");

router.get("/", async (req, res, next) => {
  try {
    const { search = "", topic = "" } = req.query;
    const result = await db.query(
      `SELECT t.id, t.title, t.topic, t.body, t.created_at, u.name AS author,
              (b.user_id IS NOT NULL) AS bookmarked
       FROM tips t JOIN users u ON u.id=t.author_id
       LEFT JOIN tip_bookmarks b ON b.tip_id=t.id AND b.user_id=$3
       WHERE ($1='' OR (t.title || ' ' || t.body) ILIKE '%' || $1 || '%')
         AND ($2='' OR t.topic=$2)
       ORDER BY t.created_at DESC`,
      [search, topic, req.user?.id || null]
    );
    res.json({ tips: result.rows });
  } catch (err) { next(err); }
});

router.post("/:id/bookmark", authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.query("SELECT 1 FROM tip_bookmarks WHERE tip_id=$1 AND user_id=$2", [id, req.user.id]);
    if (existing.rowCount) {
      await db.query("DELETE FROM tip_bookmarks WHERE tip_id=$1 AND user_id=$2", [id, req.user.id]);
      return res.json({ bookmarked: false });
    }
    await db.query("INSERT INTO tip_bookmarks (tip_id,user_id) VALUES ($1,$2)", [id, req.user.id]);
    res.json({ bookmarked: true });
  } catch (err) {
    if (err.code === "23503") return res.status(404).json({ error: "Tip not found." });
    next(err);
  }
});

router.patch("/:id", authenticate, async (req, res, next) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ error: "Administrator access is required." });
    const { title, topic, body } = req.body;
    if (!title?.trim() || !body?.trim() || !["Safety", "Energy saving", "Backup power"].includes(topic))
      return res.status(400).json({ error: "Title, advice and a valid topic are required." });
    const result = await db.query(`UPDATE tips SET title=$1, topic=$2, body=$3 WHERE id=$4
      RETURNING id,title,topic,body,created_at`, [title.trim(), topic, body.trim(), Number(req.params.id)]);
    if (!result.rowCount) return res.status(404).json({ error: "Advisory not found." });
    res.json({ tip: result.rows[0] });
  } catch (err) { next(err); }
});

router.post("/", authenticate, async (req, res, next) => {
  try {
    const { title, topic, body } = req.body;
    if (req.user.role !== "admin") return res.status(403).json({ error: "Administrator access is required." });
    if (!title?.trim() || !body?.trim() || !["Safety", "Energy saving", "Backup power"].includes(topic)) {
      return res.status(400).json({ error: "Title, advice and a valid topic are required." });
    }
    const result = await db.query(
      `INSERT INTO tips (author_id,title,topic,body) VALUES ($1,$2,$3,$4)
       RETURNING id,title,topic,body,created_at`,
      [req.user.id, title.trim(), topic, body.trim()]
    );
    res.status(201).json({ tip: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
