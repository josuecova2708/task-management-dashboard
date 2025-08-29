// frontend/src/components/boards/KanbanBoard.jsx
import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useProject } from '../../contexts/ProjectContext';
import BoardColumn from './BoardColumn';
import TaskCard from './TaskCard';
import CreateTaskModal from './CreateTaskModal';
import TaskDetailModal from './TaskDetailModal';
import LoadingSpinner from '../common/LoadingSpinner';
import { Plus } from 'lucide-react';

export default function KanbanBoard({ projectId }) {
  const { 
    currentProject, 
    boards, 
    tasks, 
    loading, 
    error, 
    moveTask, 
    createBoard 
  } = useProject();
  
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [selectedBoardId, setSelectedBoardId] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);

  const handleDragEnd = async (result) => {
    const { destination, source, draggableId, type } = result;

    // Dropped outside the list
    if (!destination) {
      return;
    }

    // Dropped in the same position
    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    if (type === 'task') {
      const sourceBoardId = parseInt(source.droppableId);
      const destBoardId = parseInt(destination.droppableId);
      const taskId = parseInt(draggableId);

      // Calculate new position
      const destTasks = tasks[destBoardId] || [];
      let newPosition;

      if (destTasks.length === 0) {
        newPosition = 1;
      } else if (destination.index === 0) {
        newPosition = Math.max(1, destTasks[0].position / 2);
      } else if (destination.index >= destTasks.length) {
        newPosition = destTasks[destTasks.length - 1].position + 1;
      } else {
        const beforeTask = destTasks[destination.index - 1];
        const afterTask = destTasks[destination.index];
        newPosition = (beforeTask.position + afterTask.position) / 2;
      }

      // Ensure newPosition is a valid number
      if (!newPosition || isNaN(newPosition)) {
        newPosition = 1;
      }

      try {
        await moveTask(projectId, sourceBoardId, taskId, sourceBoardId, destBoardId, newPosition);
      } catch (error) {
        console.error('Failed to move task:', error);
      }
    }
  };

  const handleCreateTask = (boardId) => {
    setSelectedBoardId(boardId);
    setShowCreateTaskModal(true);
  };

  const handleTaskClick = (task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const handleCreateBoard = async () => {
    const name = prompt('Enter board name:');
    if (name && name.trim()) {
      try {
        await createBoard(projectId, { name: name.trim() });
      } catch (error) {
        console.error('Failed to create board:', error);
      }
    }
  };

  if (loading && !currentProject) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-600 mb-2">Error loading project</p>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Project not found</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Project Header */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: currentProject.color }}
            />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {currentProject.name}
              </h1>
              {currentProject.description && (
                <p className="text-gray-600 text-sm mt-1">
                  {currentProject.description}
                </p>
              )}
            </div>
          </div>
          
          <button
            onClick={handleCreateBoard}
            className="inline-flex items-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            <Plus className="w-4 h-4 mr-1" />
            Add Board
          </button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 overflow-x-auto p-6">
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex space-x-6 min-h-full">
            {boards.map((board) => (
              <div key={board.id} className="flex-shrink-0 w-80">
                <BoardColumn
                  board={board}
                  tasks={tasks[board.id] || []}
                  onCreateTask={() => handleCreateTask(board.id)}
                  onTaskClick={handleTaskClick}
                />
              </div>
            ))}
            
            {boards.length === 0 && (
              <div className="flex items-center justify-center w-full h-64">
                <div className="text-center">
                  <p className="text-gray-500 mb-4">No boards found</p>
                  <button
                    onClick={handleCreateBoard}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Your First Board
                  </button>
                </div>
              </div>
            )}
          </div>
        </DragDropContext>
      </div>

      {/* Modals */}
      {showCreateTaskModal && (
        <CreateTaskModal
          isOpen={showCreateTaskModal}
          boardId={selectedBoardId}
          onClose={() => {
            setShowCreateTaskModal(false);
            setSelectedBoardId(null);
          }}
        />
      )}

      {showTaskModal && selectedTask && (
        <TaskDetailModal
          isOpen={showTaskModal}
          task={selectedTask}
          onClose={() => {
            setShowTaskModal(false);
            setSelectedTask(null);
          }}
        />
      )}
    </div>
  );
}