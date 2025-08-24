import React, { useContext, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Box,
  Avatar,
  Divider
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import AuthContext from '../../context/AuthContext';
import NotificationContext from '../../context/NotificationContext';

const Header: React.FC = () => {
  const { isAuthenticated, isAdmin, user, logout } = useContext(AuthContext);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useContext(NotificationContext);
  const navigate = useNavigate();
  
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notificationAnchorEl, setNotificationAnchorEl] = useState<null | HTMLElement>(null);
  
  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };
  
  const handleMenuClose = () => {
    setAnchorEl(null);
  };
  
  const handleNotificationOpen = (event: React.MouseEvent<HTMLElement>) => {
    setNotificationAnchorEl(event.currentTarget);
  };
  
  const handleNotificationClose = () => {
    setNotificationAnchorEl(null);
  };
  
  const handleLogout = () => {
    logout();
    handleMenuClose();
    navigate('/');
  };
  
  const handleNotificationClick = (id: string) => {
    markAsRead(id);
  };
  
  const handleMarkAllRead = () => {
    markAllAsRead();
    handleNotificationClose();
  };

  return (
    <AppBar position="static">
      <Toolbar>
        <Typography variant="h6" component={RouterLink} to="/" sx={{ flexGrow: 1, textDecoration: 'none', color: 'white' }}>
          CourseVita
        </Typography>
        
        {isAuthenticated ? (
          <>
            <IconButton color="inherit" onClick={handleNotificationOpen}>
              <Badge badgeContent={unreadCount} color="error">
                <NotificationsIcon />
              </Badge>
            </IconButton>
            
            <Menu
              anchorEl={notificationAnchorEl}
              open={Boolean(notificationAnchorEl)}
              onClose={handleNotificationClose}
              PaperProps={{
                style: {
                  maxHeight: 300,
                  width: 350,
                },
              }}
            >
              <Box sx={{ p: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle1">Notifications</Typography>
                <Button size="small" onClick={handleMarkAllRead}>Mark all read</Button>
              </Box>
              <Divider />
              
              {notifications.length === 0 ? (
                <MenuItem>
                  <Typography variant="body2">No notifications</Typography>
                </MenuItem>
              ) : (
                notifications.slice(0, 5).map((notification) => (
                  <MenuItem 
                    key={notification._id} 
                    onClick={() => handleNotificationClick(notification._id)}
                    sx={{ 
                      backgroundColor: notification.read ? 'inherit' : 'rgba(25, 118, 210, 0.08)',
                      whiteSpace: 'normal'
                    }}
                  >
                    <Box sx={{ width: '100%' }}>
                      <Typography variant="body2" sx={{ fontWeight: notification.read ? 'normal' : 'bold' }}>
                        {notification.message}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(notification.timestamp).toLocaleString()}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))
              )}
              
              {notifications.length > 5 && (
                <Box sx={{ p: 1, textAlign: 'center' }}>
                  <Button size="small" component={RouterLink} to="/dashboard" onClick={handleNotificationClose}>
                    View all
                  </Button>
                </Box>
              )}
            </Menu>
            
            <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
              <Button 
                color="inherit" 
                onClick={handleMenuOpen}
                startIcon={user?.name ? (
                  <Avatar sx={{ width: 24, height: 24 }}>{user.name.charAt(0)}</Avatar>
                ) : (
                  <AccountCircleIcon />
                )}
              >
                {user?.name || 'Account'}
              </Button>
            </Box>
            
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
            >
              <MenuItem component={RouterLink} to={isAdmin ? '/admin' : '/dashboard'} onClick={handleMenuClose}>
                Dashboard
              </MenuItem>
              <MenuItem onClick={handleLogout}>Logout</MenuItem>
            </Menu>
          </>
        ) : (
          <>
            <Button color="inherit" component={RouterLink} to="/login">
              Login
            </Button>
            <Button color="inherit" component={RouterLink} to="/register">
              Register
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default Header;