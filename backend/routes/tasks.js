const router = require('express').Router({ mergeParams: true });
const { pool } = require('../db');
const { authenticate, requireProjectMember, requireProjectAdmin } = require('../middleware/auth');

// GET /api/projects/:projectId/tasks
router.get('/', authenticate, requireProjectMember, async (req, res) => {
  try {
    const { status, assigned_to, priority } = req.query;
    let query = `
      SELECT t.*, 
        u.name AS assigned_to_name, 
        cu.name AS created_by_name,
        CASE WHEN t.due_date < CURRENT_DATE AND t.status != 'done' THEN true ELSE false END AS is_overdue
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assigned_to
      LEFT JOIN users cu ON cu.id = t.created_by
      WHERE t.project_id = $1`;
    const params = [req.params.projectId];
    let paramIdx = 2;

    if (status) { query += ` AND t.status = $${paramIdx++}`; params.push(status); }
    if (assigned_to) { query += ` AND t.assigned_to = $${paramIdx++}`; params.push(assigned_to); }
    if (priority) { query += ` AND t.priority = $${paramIdx++}`; params.push(priority); }

    query += ' ORDER BY t.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/projects/:projectId/tasks - admin only creates tasks
router.post('/', authenticate, requireProjectAdmin, async (req, res) => {
  const { title, description, assigned_to, due_date, priority } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  if (assigned_to) {
    const memberCheck = await pool.query(
      `SELECT 1 FROM projects p
       LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
       WHERE p.id = $2 AND (p.admin_id = $1 OR pm.user_id = $1)`,
      [assigned_to, req.params.projectId]
    );
    if (memberCheck.rows.length === 0)
      return res.status(400).json({ error: 'Assigned user is not a project member' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO tasks (title, description, project_id, assigned_to, created_by, due_date, priority)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [title.trim(), description?.trim() || null, req.params.projectId,
       assigned_to || null, req.user.id, due_date || null, priority || 'medium']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/projects/:projectId/tasks/:taskId - update task
// Admin: can update everything | Member: can only update status of their own task
router.put('/:taskId', authenticate, requireProjectMember, async (req, res) => {
  const { title, description, status, assigned_to, due_date, priority } = req.body;

  try {
    const taskResult = await pool.query('SELECT * FROM tasks WHERE id = $1 AND project_id = $2', 
      [req.params.taskId, req.params.projectId]);

    if (taskResult.rows.length === 0)
      return res.status(404).json({ error: 'Task not found' });

    const task = taskResult.rows[0];
    const projectResult = await pool.query('SELECT admin_id FROM projects WHERE id = $1', [req.params.projectId]);
    const isAdmin = projectResult.rows[0].admin_id === req.user.id;
    const isAssignee = task.assigned_to === req.user.id;

    if (!isAdmin && !isAssignee)
      return res.status(403).json({ error: 'You can only update tasks assigned to you' });

    if (!isAdmin && (title || description || assigned_to || due_date || priority))
      return res.status(403).json({ error: 'Only admin can update task details. You can only update status.' });

    const updatedTitle = isAdmin ? (title?.trim() || task.title) : task.title;
    const updatedDesc = isAdmin ? (description?.trim() ?? task.description) : task.description;
    const updatedAssigned = isAdmin ? (assigned_to ?? task.assigned_to) : task.assigned_to;
    const updatedDue = isAdmin ? (due_date ?? task.due_date) : task.due_date;
    const updatedPriority = isAdmin ? (priority || task.priority) : task.priority;
    const updatedStatus = status || task.status;

    const validStatuses = ['todo', 'in_progress', 'done'];
    if (status && !validStatuses.includes(status))
      return res.status(400).json({ error: 'Invalid status' });

    const result = await pool.query(
      `UPDATE tasks SET title=$1, description=$2, status=$3, assigned_to=$4, due_date=$5, priority=$6
       WHERE id=$7 RETURNING *`,
      [updatedTitle, updatedDesc, updatedStatus, updatedAssigned, updatedDue, updatedPriority, req.params.taskId]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/projects/:projectId/tasks/:taskId - admin only
router.delete('/:taskId', authenticate, requireProjectAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM tasks WHERE id = $1 AND project_id = $2', [req.params.taskId, req.params.projectId]);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
