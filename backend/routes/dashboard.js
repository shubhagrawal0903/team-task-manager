const router = require('express').Router();
const { pool } = require('../db');
const { authenticate } = require('../middleware/auth');

// GET /api/dashboard - user's overall stats
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    const projectsCount = await pool.query(
      `SELECT COUNT(DISTINCT p.id) FROM projects p
       LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
       WHERE p.admin_id = $1 OR pm.user_id = $1`,
      [userId]
    );

    const taskStats = await pool.query(
      `SELECT 
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'todo' THEN 1 ELSE 0 END) AS todo,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
        SUM(CASE WHEN due_date < CURRENT_DATE AND status != 'done' THEN 1 ELSE 0 END) AS overdue
       FROM tasks WHERE assigned_to = $1`,
      [userId]
    );

    const recentTasks = await pool.query(
      `SELECT t.id, t.title, t.status, t.priority, t.due_date, p.title AS project_title,
        CASE WHEN t.due_date < CURRENT_DATE AND t.status != 'done' THEN true ELSE false END AS is_overdue
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.assigned_to = $1
       ORDER BY t.due_date ASC NULLS LAST, t.created_at DESC
       LIMIT 10`,
      [userId]
    );

    const myProjects = await pool.query(
      `SELECT p.id, p.title,
        COUNT(DISTINCT pm2.user_id) + 1 AS member_count,
        COUNT(t.id) AS task_count,
        SUM(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) AS done_count,
        CASE WHEN p.admin_id = $1 THEN true ELSE false END AS is_admin
       FROM projects p
       LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
       LEFT JOIN project_members pm2 ON pm2.project_id = p.id
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.admin_id = $1 OR pm.user_id = $1
       GROUP BY p.id, p.title, p.admin_id
       ORDER BY p.created_at DESC LIMIT 5`,
      [userId]
    );

    res.json({
      projects_count: parseInt(projectsCount.rows[0].count),
      task_stats: taskStats.rows[0],
      recent_tasks: recentTasks.rows,
      my_projects: myProjects.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
