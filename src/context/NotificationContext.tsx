import React, { createContext, useState, useEffect, useContext, ReactNode, useCallback } from 'react';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import AuthContext from './AuthContext';

interface Notification {
  _id: string;
  userId: string;
  message: string;
  type: 'Approval' | 'Rejection' | 'Allocation' | 'Meeting';
  read: boolean;
  timestamp: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  fetchNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  unreadCount: 0,
  fetchNotifications: async () => {},
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  deleteNotification: async () => {}
});

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [socket, setSocket] = useState<Socket | null>(null);
  const { isAuthenticated, user } = useContext(AuthContext);

  // Initialize socket connection
  useEffect(() => {
    if (isAuthenticated && user) {
      const socketInstance = io(process.env.REACT_APP_API_URL || 'http://localhost:5000');
      setSocket(socketInstance);

      return () => {
        socketInstance.disconnect();
      };
    }
  }, [isAuthenticated, user]);

  // Fetch all notifications for the user
  const fetchNotifications = useCallback(async () => {
    try {
      if (!isAuthenticated || !user) {
        console.log('Not fetching notifications: User not authenticated');
        return; // Don't fetch if not authenticated
      }
      
      // Ensure token is in the headers
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found in localStorage');
        return;
      }
      
      console.log('Fetching notifications with API URL:', process.env.REACT_APP_API_URL);
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/notifications`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('Notifications fetched successfully:', res.data);
      setNotifications(res.data);
      setUnreadCount(res.data.filter((notif: Notification) => !notif.read).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      // Check if it's an authentication error
      if (axios.isAxiosError(error) && error.response) {
        console.log('Response status:', error.response.status);
        console.log('Response data:', error.response.data);
        
        // If unauthorized, clear notifications
        if (error.response.status === 401) {
          setNotifications([]);
          setUnreadCount(0);
        }
      }
      // Don't set error state to avoid UI disruption
    }
  }, [isAuthenticated, user]);


  // Listen for new notifications
  useEffect(() => {
    if (socket && user) {
      socket.on('notification', (newNotification: Notification) => {
        if (newNotification.userId === user.id) {
          setNotifications(prev => [newNotification, ...prev]);
          setUnreadCount(prev => prev + 1);
        }
      });

      return () => {
        socket.off('notification');
      };
    }
  }, [socket, user]);

  // Fetch notifications when authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      fetchNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated, user, fetchNotifications]);

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found in localStorage');
        return;
      }
      
      await axios.put(`${process.env.REACT_APP_API_URL}/api/notifications/${notificationId}/read`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setNotifications(prev =>
        prev.map(notif =>
          notif._id === notificationId ? { ...notif, read: true } : notif
        )
      );
      
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
      if (axios.isAxiosError(error) && error.response) {
        console.log('Response status:', error.response.status);
        console.log('Response data:', error.response.data);
      }
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found in localStorage');
        return;
      }
      
      await axios.put(`${process.env.REACT_APP_API_URL}/api/notifications/read-all`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setNotifications(prev =>
        prev.map(notif => ({ ...notif, read: true }))
      );
      
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      if (axios.isAxiosError(error) && error.response) {
        console.log('Response status:', error.response.status);
        console.log('Response data:', error.response.data);
      }
    }
  };

  // Delete notification
  const deleteNotification = async (notificationId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('No token found in localStorage');
        return;
      }
      
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/notifications/${notificationId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const deletedNotification = notifications.find(notif => notif._id === notificationId);
      setNotifications(prev => prev.filter(notif => notif._id !== notificationId));
      
      if (deletedNotification && !deletedNotification.read) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      if (axios.isAxiosError(error) && error.response) {
        console.log('Response status:', error.response.status);
        console.log('Response data:', error.response.data);
      }
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationContext;