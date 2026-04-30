import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const StatusBadge = ({ status, isOverdue }) => {
  if (isOverdue) return <span className="badge-overdue">Overdue</span>;
  const classes = { todo: 'badge-todo', in_progress: 'badge-in_progress', done: 'badge-done' };
  const labels = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };
  return <span className={classes[status]}>{labels[status]}</span>;
};

const PriorityDot = ({ priority }) => {
  const colors = { low: 'bg-gray-400', medium: 'bg-yellow-500', high: 'bg-red-500' };
  return <span className={`inline-block w-2 h-2 rounded-full ${colors[priority]}`} title={priority} />;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(res => setData(res.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
    </div>
  );

  const stats = data?.task_stats || {};

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Good day, {user?.name?.split(' ')[0]} 👋</h2>
        <p className="text-gray-500 text-sm mt-1">Here's what's on your plate</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {[
          { label: 'Projects', value: data?.projects_count || 0, color: 'blue' },
          { label: 'Total Tasks', value: stats.total || 0, color: 'gray' },
          { label: 'To Do', value: stats.todo || 0, color: 'gray' },
          { label: 'In Progress', value: stats.in_progress || 0, color: 'blue' },
          { label: 'Overdue', value: stats.overdue || 0, color: 'red' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500 font-medium">{label}</p>
            <p className={`text-2xl font-bold mt-1 ${color === 'red' ? 'text-red-600' : color === 'blue' ? 'text-blue-600' : 'text-gray-800'}`}>
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Tasks */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-base font-semibold text-gray-800 mb-4">Your Tasks</h3>
          {data?.recent_tasks?.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No tasks assigned yet</p>
          ) : (
            <div className="space-y-3">
              {data?.recent_tasks?.map(task => (
                <div key={task.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <PriorityDot priority={task.priority} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{task.title}</p>
                    <p className="text-xs text-gray-400">{task.project_title}</p>
                  </div>
                  <StatusBadge status={task.status} isOverdue={task.is_overdue} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Projects */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-800">My Projects</h3>
            <Link to="/projects" className="text-xs text-blue-600 hover:underline">View all</Link>
          </div>
          {data?.my_projects?.length === 0 ? (
            <p className="text-gray-400 text-sm text-center py-8">No projects yet</p>
          ) : (
            <div className="space-y-3">
              {data?.my_projects?.map(project => {
                const progress = project.task_count > 0 ? Math.round((project.done_count / project.task_count) * 100) : 0;
                return (
                  <Link key={project.id} to={`/projects/${project.id}`} className="block">
                    <div className="p-3 rounded-lg hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-gray-800">{project.title}</p>
                        <div className="flex items-center gap-2">
                          {project.is_admin && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-medium">Admin</span>}
                          <span className="text-xs text-gray-400">{project.task_count} tasks</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                          <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${progress}%` }} />
                        </div>
                        <span className="text-xs text-gray-400">{progress}%</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
