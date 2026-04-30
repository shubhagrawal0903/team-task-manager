const jwt = require('jsonwebtoken');
const { pool } = require('../db');

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [decoded.id]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'User not found' });
    req.user = result.rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Only project admin can perform action
const requireProjectAdmin = async (req, res, next) => {
  const projectId = req.params.projectId || req.params.id;
  const result = await pool.query('SELECT admin_id FROM projects WHERE id = $1', [projectId]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Project not found' });
  if (result.rows[0].admin_id !== req.user.id) {
    return res.status(403).json({ error: 'Only project admin can perform this action' });
  }
  next();
};

// Check if user is member OR admin of the project
const requireProjectMember = async (req, res, next) => {
  const projectId = req.params.projectId || req.params.id;
  const result = await pool.query(
    `SELECT p.id FROM projects p
     LEFT JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
     WHERE p.id = $2 AND (p.admin_id = $1 OR pm.user_id = $1)`,
    [req.user.id, projectId]
  );
  if (result.rows.length === 0) {
    return res.status(403).json({ error: 'Access denied: not a project member' });
  }
  next();
};

module.exports = { authenticate, requireProjectAdmin, requireProjectMember };
