// frontend/src/components/boards/TaskCard.jsx
import { Calendar, MessageCircle, User, AlertCircle } from 'lucide-react';

const PRIORITY_COLORS = {
  low: 'text-green-600 bg-green-50',
  medium: 'text-yellow-600 bg-yellow-50',
  high: 'text-red-600 bg-red-50'
};

const PRIORITY_ICONS = {
  high: AlertCircle
};

export default function TaskCard({ task, onClick, isDragging }) {
  const formatDueDate = (dateString) => {
    if (!dateString) return null;
    
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = date - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      return { text: 'Overdue', isOverdue: true };
    } else if (diffDays === 0) {
      return { text: 'Today', isToday: true };
    } else if (diffDays === 1) {
      return { text: 'Tomorrow', isUpcoming: true };
    } else if (diffDays <= 7) {
      return { text: `${diffDays} days`, isUpcoming: true };
    }
    
    return { 
      text: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), 
      isNormal: true 
    };
  };

  const dueDate = formatDueDate(task.due_date);
  const PriorityIcon = PRIORITY_ICONS[task.priority];

  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-lg border border-gray-200 p-4 cursor-pointer hover:shadow-md transition-all ${
        isDragging ? 'shadow-lg rotate-2' : 'hover:border-gray-300'
      }`}
    >
      {/* Priority and Due Date */}
      {(task.priority === 'high' || dueDate) && (
        <div className="flex items-center justify-between mb-3">
          {task.priority === 'high' && PriorityIcon && (
            <div className="flex items-center">
              <PriorityIcon className="w-4 h-4 text-red-500" />
            </div>
          )}
          
          {dueDate && (
            <div
              className={`flex items-center text-xs px-2 py-1 rounded-full ${
                dueDate.isOverdue
                  ? 'text-red-700 bg-red-100'
                  : dueDate.isToday
                  ? 'text-orange-700 bg-orange-100'
                  : dueDate.isUpcoming
                  ? 'text-blue-700 bg-blue-100'
                  : 'text-gray-600 bg-gray-100'
              }`}
            >
              <Calendar className="w-3 h-3 mr-1" />
              {dueDate.text}
            </div>
          )}
        </div>
      )}

      {/* Task Title */}
      <h4 className="font-medium text-gray-900 mb-2 line-clamp-2">
        {task.title}
      </h4>

      {/* Task Description */}
      {task.description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Bottom Row */}
      <div className="flex items-center justify-between">
        {/* Assignee */}
        <div className="flex items-center">
          {task.assignee ? (
            <div className="flex items-center">
              {task.assignee.avatar_url ? (
                <img
                  src={task.assignee.avatar_url}
                  alt={task.assignee.full_name}
                  className="w-6 h-6 rounded-full border border-gray-200"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center">
                  <User className="w-3 h-3 text-gray-500" />
                </div>
              )}
              <span className="text-xs text-gray-600 ml-2 truncate max-w-[80px]">
                {task.assignee.full_name}
              </span>
            </div>
          ) : (
            <div className="flex items-center text-gray-400">
              <User className="w-4 h-4" />
              <span className="text-xs ml-1">Unassigned</span>
            </div>
          )}
        </div>

        {/* Comments Count */}
        {task.comment_count > 0 && (
          <div className="flex items-center text-gray-500">
            <MessageCircle className="w-4 h-4 mr-1" />
            <span className="text-xs">{task.comment_count}</span>
          </div>
        )}
      </div>

      {/* Priority Badge (for non-high priorities) */}
      {task.priority !== 'high' && task.priority !== 'medium' && (
        <div className="mt-2 pt-2 border-t border-gray-100">
          <span
            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              PRIORITY_COLORS[task.priority] || 'text-gray-600 bg-gray-50'
            }`}
          >
            {task.priority}
          </span>
        </div>
      )}
    </div>
  );
}