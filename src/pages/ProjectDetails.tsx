import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Paper,
  Button,
  Chip,
  Divider,
  CircularProgress,
  Alert,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar
} from '@mui/material';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

interface Project {
  _id: string;
  title: string;
  description: string;
  allocatedUsers: string[];
  createdAt: string;
}

interface Application {
  _id: string;
  projectId: {
    _id: string;
    title: string;
    description: string;
  } | string;
  userId: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Allocated';
  submittedAt: string;
}

const ProjectDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useContext(AuthContext);
  
  const [project, setProject] = useState<Project | null>(null);
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [snackbar, setSnackbar] = useState<{open: boolean, message: string, severity: 'success' | 'error'}>({ 
    open: false, 
    message: '', 
    severity: 'success' 
  });

  useEffect(() => {
    const fetchProjectDetails = async () => {
      try {
        setLoading(true);
        
        // Fetch project details
        const projectRes = await axios.get(`${process.env.REACT_APP_API_URL}/api/projects/${id}`);
        setProject(projectRes.data);
        
        // If user is authenticated, check if they have already applied
        if (isAuthenticated && user) {
          try {
            console.log('Fetching applications for user:', user.id);
            const applicationRes = await axios.get(`${process.env.REACT_APP_API_URL}/api/applications/my-applications`);
            console.log('Applications fetched:', applicationRes.data);
            
            const userApplication = applicationRes.data.find((app: any) => {
              const appProjectId = typeof app.projectId === 'object' ? app.projectId._id : app.projectId;
              console.log('Comparing application project ID:', appProjectId, 'with current project ID:', id);
              return appProjectId === id;
            });
            
            if (userApplication) {
              console.log('Found matching application:', userApplication);
              setApplication(userApplication);
            }
          } catch (err) {
            console.error('Error fetching user applications:', err);
            // Don't set error state to avoid UI disruption
          }
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching project details:', err);
        setError('Failed to load project details. Please try again later.');
        setLoading(false);
      }
    };

    fetchProjectDetails();
  }, [id, isAuthenticated, user]);

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/project/${id}` } });
      return;
    }
    
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
  };

  const handleConfirmApplication = async () => {
    try {
      const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/applications`, {
        projectId: id
      });
      
      setApplication(res.data.application);
      setDialogOpen(false);
      
      setSnackbar({
        open: true,
        message: 'Application submitted successfully',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error submitting application:', err);
      setDialogOpen(false);
      
      setSnackbar({
        open: true,
        message: 'Failed to submit application. Please try again later.',
        severity: 'error'
      });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const getApplicationStatusChip = () => {
    if (!application) return null;
    
    let color: 'warning' | 'info' | 'error' | 'success' = 'warning';
    
    switch (application.status) {
      case 'Pending':
        color = 'warning';
        break;
      case 'Approved':
        color = 'info';
        break;
      case 'Rejected':
        color = 'error';
        break;
      case 'Allocated':
        color = 'success';
        break;
    }
    
    return (
      <Chip 
        label={`Application Status: ${application.status}`} 
        color={color} 
        sx={{ mt: 2 }}
      />
    );
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !project) {
    return (
      <Container maxWidth="md" sx={{ mt: 4 }}>
        <Alert severity="error">{error || 'Project not found'}</Alert>
        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Button variant="contained" onClick={() => navigate('/')}>
            Back to Projects
          </Button>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {project.title}
        </Typography>
        
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="caption" color="text.secondary">
            Created on {new Date(project.createdAt).toLocaleDateString()}
          </Typography>
          
          {user?.role === 'Admin' && (
            <Chip 
              label={`${project.allocatedUsers?.length || 0} Users Allocated`} 
              color="primary" 
              variant="outlined" 
            />
          )}
        </Box>
        
        <Divider sx={{ mb: 3 }} />
        
        <Typography variant="body1" paragraph>
          {project.description}
        </Typography>
        
        <Box sx={{ mt: 4 }}>
          {application ? (
            <>
              {getApplicationStatusChip()}
              <Typography variant="body2" sx={{ mt: 1 }}>
                Applied on {new Date(application.submittedAt).toLocaleDateString()}
              </Typography>
            </>
          ) : (
            user?.role !== 'Admin' && (
              <Button 
                variant="contained" 
                color="primary" 
                onClick={handleApplyClick}
              >
                Apply for this Project
              </Button>
            )
          )}
        </Box>
      </Paper>
      
      {/* Application Confirmation Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
      >
        <DialogTitle>Confirm Application</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to apply for this project? Once submitted, you cannot withdraw your application.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleConfirmApplication} variant="contained">
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Snackbar for notifications */}
      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={6000} 
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity} 
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default ProjectDetails;