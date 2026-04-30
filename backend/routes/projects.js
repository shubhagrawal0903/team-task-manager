const router = require('express').Router();
const { pool } = require('../db');
const { authenticate, requireProjectAdmin, requireProjectMember } = require('../middleware/auth');

// GET /api/projects - get projects where user is admin or member
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT p.*, u.name AS admin_name,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') AS done_count,
        (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) + 1 AS member_count
       FROM projects p
       JOIN users u ON u.id = p.admin_id
       LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
       WHERE p.admin_id = $1 OR pm.user_id = $1
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/projects - create project (any authenticated user becomes admin)
router.post('/', authenticate, async (req, res) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const result = await pool.query(
      'INSERT INTO projects (title, description, admin_id) VALUES ($1, $2, $3) RETURNING *',
      [title.trim(), description?.trim() || null, req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/projects/:id - project details with members
router.get('/:id', authenticate, requireProjectMember, async (req, res) => {
  try {
    const project = await pool.query(
      `SELECT p.*, u.name AS admin_name FROM projects p
       JOIN users u ON u.id = p.admin_id WHERE p.id = $1`,
      [req.params.id]
    );
    const members = await pool.query(
      `SELECT u.id, u.name, u.email, u.role FROM users u
       JOIN project_members pm ON pm.user_id = u.id WHERE pm.project_id = $1`,
      [req.params.id]
    );
    const admin = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [project.rows[0].admin_id]
    );
    res.json({
      ...project.rows[0],
      members: [{ ...admin.rows[0], is_admin: true }, ...members.rows]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/projects/:id - update project (admin only)
router.put('/:id', authenticate, requireProjectAdmin, async (req, res) => {
  const { title, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const result = await pool.query(
      'UPDATE projects SET title = $1, description = $2 WHERE id = $3 RETURNING *',
      [title.trim(), description?.trim() || null, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/projects/:id - delete project (admin only)
router.delete('/:id', authenticate, requireProjectAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM projects WHERE id = $1', [req.params.id]);
    res.json({ message: 'Project deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/projects/:id/members - add member by email (admin only)
router.post('/:id/members', authenticate, requireProjectAdmin, async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  try {
    const userResult = await pool.query('SELECT id, name, email FROM users WHERE email = $1', [email.toLowerCase()]);
    if (userResult.rows.length === 0)
      return res.status(404).json({ error: 'User not found with this email' });

    const user = userResult.rows[0];
    const project = await pool.query('SELECT admin_id FROM projects WHERE id = $1', [req.params.id]);

    if (project.rows[0].admin_id === user.id)
      return res.status(400).json({ error: 'User is already the project admin' });

    await pool.query(
      'INSERT INTO project_members (project_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.params.id, user.id]
    );
    res.json({ message: 'Member added', user });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/projects/:id/members/:userId - remove member (admin only)
router.delete('/:id/members/:userId', authenticate, requireProjectAdmin, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM project_members WHERE project_id = $1 AND user_id = $2',
      [req.params.id, req.params.userId]
    );
    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
