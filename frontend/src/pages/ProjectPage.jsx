// frontend/src/pages/ProjectPage.jsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useProject } from '../contexts/ProjectContext';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import KanbanBoard from '../components/boards/KanbanBoard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import UserPresence from '../components/common/UserPresence';
import { ArrowLeft, Settings, Users, MoreVertical } from 'lucide-react';

export default function ProjectPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { currentProject, fetchProject, loading, error } = useProject();
  const { joinProjectRoom, leaveProjectRoom } = useSocket();
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    if (projectId) {
      fetchProject(parseInt(projectId)).then(() => {
        // Join the project's Socket.io room after successful project fetch
        joinProjectRoom(parseInt(projectId));
      }).catch((error) => {
        console.error('Failed to fetch project:', error);
        // If project not found or access denied, redirect to dashboard
        if (error.status === 404 || error.status === 403) {
          navigate('/dashboard');
        }
      });
    }

    // Cleanup: leave project room when component unmounts or projectId changes
    return () => {
      leaveProjectRoom();
    };
  }, [projectId, fetchProject, navigate, joinProjectRoom, leaveProjectRoom]);

  const handleBack = () => {
    navigate('/dashboard');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading && !currentProject) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error && !currentProject) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Project Not Found
          </h2>
          <p className="text-gray-600 mb-4">
            The project you're looking for doesn't exist or you don't have access to it.
          </p>
          <button
            onClick={handleBack}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm border-b flex-shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleBack}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Dashboard
              </button>
              
              {currentProject && (
                <div className="flex items-center space-x-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: currentProject.color }}
                  />
                  <h1 className="text-xl font-semibold text-gray-900">
                    {currentProject.name}
                  </h1>
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-4">
              {/* User Presence */}
              <UserPresence />
              
              {/* Project Actions */}
              <div className="flex items-center space-x-2">
                <button
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Project members"
                >
                  <Users className="w-5 h-5" />
                </button>
                <button
                  className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Project settings"
                >
                  <Settings className="w-5 h-5" />
                </button>
                
                {/* User Menu */}
                <div className="relative">
                  <button
                    onClick={() => setShowMenu(!showMenu)}
                    className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    <span className="text-sm">{user?.full_name}</span>
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  
                  {showMenu && (
                    <div className="absolute right-0 top-10 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10 min-w-[120px]">
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                      >
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden">
        {currentProject ? (
          <KanbanBoard projectId={parseInt(projectId)} />
        ) : (
          <div className="flex items-center justify-center h-full">
            <LoadingSpinner size="lg" />
          </div>
        )}
      </main>
    </div>
  );
}