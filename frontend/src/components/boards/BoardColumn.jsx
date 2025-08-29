// frontend/src/components/boards/BoardColumn.jsx
import { Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus, MoreHorizontal } from 'lucide-react';
import TaskCard from './TaskCard';

export default function BoardColumn({ board, tasks, onCreateTask, onTaskClick }) {
  return (
    <div className="flex flex-col h-full">
      {/* Column Header */}
      <div className="flex-shrink-0 mb-4">
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: board.color }}
            />
            <h3 className="font-medium text-gray-900">{board.name}</h3>
            <span className="text-sm text-gray-500 bg-gray-200 px-2 py-1 rounded-full">
              {tasks.length}
            </span>
          </div>
          
          <div className="flex items-center space-x-1">
            <button
              onClick={onCreateTask}
              className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded transition-colors"
              title="Add task"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded transition-colors"
              title="More options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tasks */}
      <Droppable droppableId={board.id.toString()} type="task">
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 space-y-3 min-h-[200px] p-2 rounded-lg transition-colors ${
              snapshot.isDraggingOver 
                ? 'bg-blue-50 border-2 border-blue-200 border-dashed' 
                : 'bg-transparent'
            }`}
          >
            {tasks
              .sort((a, b) => a.position - b.position)
              .map((task, index) => (
                <Draggable
                  key={task.id}
                  draggableId={task.id.toString()}
                  index={index}
                >
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      style={{
                        ...provided.draggableProps.style,
                        transform: snapshot.isDragging
                          ? `${provided.draggableProps.style?.transform} rotate(5deg)`
                          : provided.draggableProps.style?.transform,
                      }}
                      className={`${
                        snapshot.isDragging ? 'opacity-75 shadow-xl' : ''
                      }`}
                    >
                      <TaskCard
                        task={task}
                        onClick={() => onTaskClick(task)}
                        isDragging={snapshot.isDragging}
                      />
                    </div>
                  )}
                </Draggable>
              ))}
            {provided.placeholder}
            
            {tasks.length === 0 && !snapshot.isDraggingOver && (
              <div className="flex items-center justify-center h-32 border-2 border-gray-200 border-dashed rounded-lg">
                <div className="text-center">
                  <p className="text-gray-400 text-sm mb-2">No tasks yet</p>
                  <button
                    onClick={onCreateTask}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    Add your first task
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Droppable>

      {/* Add Task Button */}
      <div className="flex-shrink-0 mt-3">
        <button
          onClick={onCreateTask}
          className="w-full flex items-center justify-center px-3 py-2 text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors group"
        >
          <Plus className="w-4 h-4 mr-2 group-hover:text-blue-600" />
          <span className="group-hover:text-blue-600">Add a task</span>
        </button>
      </div>
    </div>
  );
}