import React from 'react';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';

export default function UserPresence() {
  const { onlineUsers } = useSocket();
  const { user } = useAuth();

  if (!onlineUsers.length) {
    return null;
  }

  return (
    <div className="flex items-center space-x-2">
      <span className="text-sm text-gray-600">Online:</span>
      <div className="flex -space-x-2">
        {onlineUsers.slice(0, 5).map((onlineUser) => (
          <div
            key={onlineUser.id}
            className="relative"
            title={onlineUser.fullName || onlineUser.full_name}
          >
            {onlineUser.avatarUrl || onlineUser.avatar_url ? (
              <img
                src={onlineUser.avatarUrl || onlineUser.avatar_url}
                alt={onlineUser.fullName || onlineUser.full_name}
                className="w-8 h-8 rounded-full border-2 border-white bg-gray-200"
              />
            ) : (
              <div className="w-8 h-8 rounded-full border-2 border-white bg-blue-500 flex items-center justify-center">
                <span className="text-white text-sm font-medium">
                  {(onlineUser.fullName || onlineUser.full_name)?.charAt(0) || 'U'}
                </span>
              </div>
            )}
            
            {/* Online indicator */}
            <div className="absolute -bottom-0 -right-0 w-3 h-3 bg-green-400 border-2 border-white rounded-full"></div>
          </div>
        ))}
        
        {onlineUsers.length > 5 && (
          <div className="w-8 h-8 rounded-full border-2 border-white bg-gray-400 flex items-center justify-center">
            <span className="text-white text-xs font-medium">
              +{onlineUsers.length - 5}
            </span>
          </div>
        )}
      </div>
      
      {onlineUsers.length > 0 && (
        <span className="text-xs text-gray-500">
          ({onlineUsers.length} online)
        </span>
      )}
    </div>
  );
}