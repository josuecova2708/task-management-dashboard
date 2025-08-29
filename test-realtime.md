# Real-time Collaboration Testing Guide

## Setup for Testing

1. **Start the Backend**:
   ```bash
   cd backend
   npm run dev
   ```

2. **Start the Frontend**:
   ```bash
   cd frontend  
   npm run dev
   ```

3. **Create Test User**:
   - Go to http://localhost:5173/register
   - Create a test user account
   - Login with the account

4. **Create Test Project**:
   - Go to dashboard
   - Create a new project
   - Note the project URL (e.g., /project/1)

## Real-time Features to Test

### 1. User Presence Testing
- **Open two browser tabs** with the same project page
- **Login with the same user** in both tabs
- You should see your user avatar in the "Online" section

### 2. Task Creation Real-time Updates
- **Open two browser tabs** with the same project
- In Tab 1: Create a new task
- In Tab 2: The new task should appear automatically without refresh

### 3. Task Movement Real-time Updates  
- **Open two browser tabs** with the same project
- In Tab 1: Drag a task to a different board column
- In Tab 2: The task should move automatically without refresh

### 4. Task Updates Real-time Updates
- **Open two browser tabs** with the same project  
- In Tab 1: Edit a task (title, description, etc.)
- In Tab 2: The changes should appear automatically without refresh

### 5. Multi-user Testing (Advanced)
- **Register multiple test accounts**
- **Open different browsers** (Chrome, Firefox, etc.) or incognito tabs
- **Login with different users** in each browser
- Test all the above scenarios across different users
- Check that user presence shows multiple users online

## Console Logs to Monitor

### Backend Console Should Show:
```
Socket authenticated for user: user@example.com (1)  
User 1 joined project room project:1
Real-time: Task created by user 1
Broadcasting to project:1 - task-created
```

### Frontend Console Should Show:
```
Socket connected: abc123
Joining project room: 1
Real-time: Task created { task: {...}, createdBy: {...} }
Real-time: User joined { user: {...}, projectId: 1 }
```

## Expected Real-time Events

1. **task-created**: New tasks appear instantly across all tabs
2. **task-updated**: Task changes sync immediately  
3. **task-moved**: Drag & drop updates happen live
4. **task-deleted**: Task removals sync instantly
5. **user-joined**: Online user list updates when users join
6. **user-left**: Online user list updates when users leave

## Troubleshooting

### No Real-time Updates
- Check browser console for socket connection errors
- Verify backend logs show socket authentication
- Ensure JWT tokens are valid
- Check that project room joining is working

### Socket Connection Issues
- Verify backend is running on port 5000
- Check CORS configuration allows localhost:5173
- Ensure Socket.io versions match between client/server

### User Presence Not Working
- Check that Socket.io room management is working
- Verify UserPresence component is rendered
- Look for 'user-joined' events in console

## Success Criteria

✅ **All real-time features work correctly**  
✅ **User presence indicators update live**  
✅ **No console errors**  
✅ **Multi-tab synchronization works**  
✅ **Multi-user collaboration functions**

Your real-time collaboration system is ready when all these tests pass!