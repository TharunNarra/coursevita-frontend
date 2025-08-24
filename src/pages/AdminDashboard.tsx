import React, { useState, useEffect, useContext } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid as MuiGrid,
  Tabs,
  Tab,
  Button,
  TextField,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  CircularProgress,
  Alert,
  Snackbar
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { SelectChangeEvent } from '@mui/material/Select';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';

import axios from 'axios';
import AuthContext from '../context/AuthContext';

interface StyledGridProps {
  item?: boolean;
  container?: boolean;
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
  spacing?: number;
}

const Grid = styled(MuiGrid)<StyledGridProps>(({ theme }) => ({}));

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  batch?: string;
  assignedRole?: string;
}

interface Project {
  _id: string;
  title: string;
  description: string;
  allocatedUsers: string[];
  createdAt: string;
}

interface Application {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  projectId: {
    _id: string;
    title: string;
  };
  status: 'Pending' | 'Approved' | 'Rejected' | 'Allocated';
  submittedAt: string;
  updatedAt: string;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = (props) => {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
};

const AdminDashboard: React.FC = () => {
  const { user } = useContext(AuthContext);
  const [tabValue, setTabValue] = useState<number>(0);
  
  // Users state
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userDialogOpen, setUserDialogOpen] = useState<boolean>(false);
  const [userBatch, setUserBatch] = useState<string>('');
  const [userRole, setUserRole] = useState<string>('');
  
  // Projects state
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectDialogOpen, setProjectDialogOpen] = useState<boolean>(false);
  const [projectTitle, setProjectTitle] = useState<string>('');
  const [projectDescription, setProjectDescription] = useState<string>('');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  
  // Applications state
  const [applications, setApplications] = useState<Application[]>([]);
  
  // Allocation state
  const [allocationDialogOpen, setAllocationDialogOpen] = useState<boolean>(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  
  // UI state
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{open: boolean, message: string, severity: 'success' | 'error'}>({ 
    open: false, 
    message: '', 
    severity: 'success' 
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch data based on active tab
        if (tabValue === 0) {
          const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/users`);
          setUsers(res.data);
        } else if (tabValue === 1) {
          const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/projects`);
          setProjects(res.data);
        } else if (tabValue === 2) {
          const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/applications`);
          setApplications(res.data);
        }
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load data. Please try again later.');
        setLoading(false);
      }
    };

    fetchData();
  }, [tabValue]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  // User management functions
  const handleOpenUserDialog = (user: User) => {
    setSelectedUser(user);
    setUserBatch(user.batch || '');
    setUserRole(user.assignedRole || '');
    setUserDialogOpen(true);
  };

  const handleCloseUserDialog = () => {
    setUserDialogOpen(false);
    setSelectedUser(null);
    setUserBatch('');
    setUserRole('');
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    
    try {
      await axios.put(`${process.env.REACT_APP_API_URL}/api/users/assign-batch-role`, {
        userId: selectedUser._id,
        batch: userBatch,
        assignedRole: userRole
      });
      
      // Update local state
      setUsers(users.map(user => 
        user._id === selectedUser._id 
          ? { ...user, batch: userBatch, assignedRole: userRole } 
          : user
      ));
      
      setSnackbar({
        open: true,
        message: 'User updated successfully',
        severity: 'success'
      });
      
      handleCloseUserDialog();
    } catch (err) {
      console.error('Error updating user:', err);
      setSnackbar({
        open: true,
        message: 'Failed to update user',
        severity: 'error'
      });
    }
  };

  // Project management functions
  const handleOpenProjectDialog = (project?: Project) => {
    if (project) {
      setEditingProject(project);
      setProjectTitle(project.title);
      setProjectDescription(project.description);
    } else {
      setEditingProject(null);
      setProjectTitle('');
      setProjectDescription('');
    }
    setProjectDialogOpen(true);
  };

  const handleCloseProjectDialog = () => {
    setProjectDialogOpen(false);
    setEditingProject(null);
    setProjectTitle('');
    setProjectDescription('');
  };

  const handleSaveProject = async () => {
    try {
      if (editingProject) {
        // Update existing project
        await axios.put(`${process.env.REACT_APP_API_URL}/api/projects/${editingProject._id}`, {
          title: projectTitle,
          description: projectDescription
        });
        
        // Update local state
        setProjects(projects.map(project => 
          project._id === editingProject._id 
            ? { ...project, title: projectTitle, description: projectDescription } 
            : project
        ));
        
        setSnackbar({
          open: true,
          message: 'Project updated successfully',
          severity: 'success'
        });
      } else {
        // Create new project
        const res = await axios.post(`${process.env.REACT_APP_API_URL}/api/projects`, {
          title: projectTitle,
          description: projectDescription
        });
        
        // Update local state
        setProjects([...projects, res.data]);
        
        setSnackbar({
          open: true,
          message: 'Project created successfully',
          severity: 'success'
        });
      }
      
      handleCloseProjectDialog();
    } catch (err) {
      console.error('Error saving project:', err);
      setSnackbar({
        open: true,
        message: 'Failed to save project',
        severity: 'error'
      });
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      await axios.delete(`${process.env.REACT_APP_API_URL}/api/projects/${projectId}`);
      
      // Update local state
      setProjects(projects.filter(project => project._id !== projectId));
      
      setSnackbar({
        open: true,
        message: 'Project deleted successfully',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error deleting project:', err);
      setSnackbar({
        open: true,
        message: 'Failed to delete project',
        severity: 'error'
      });
    }
  };

  // Application management functions
  const handleUpdateApplicationStatus = async (applicationId: string, status: string) => {
    try {
      await axios.put(`${process.env.REACT_APP_API_URL}/api/applications/${applicationId}`, { status });
      
      // Update local state
      setApplications(applications.map(app => 
        app._id === applicationId 
          ? { ...app, status: status as 'Pending' | 'Approved' | 'Rejected' | 'Allocated' } 
          : app
      ));
      
      setSnackbar({
        open: true,
        message: 'Application status updated successfully',
        severity: 'success'
      });
    } catch (err) {
      console.error('Error updating application status:', err);
      setSnackbar({
        open: true,
        message: 'Failed to update application status',
        severity: 'error'
      });
    }
  };

  // Allocation functions
  const handleOpenAllocationDialog = async (project: Project) => {
    try {
      setSelectedProject(project);
      
      // Fetch all users to select for allocation
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/api/users`);
      setAvailableUsers(res.data);
      
      // Set currently allocated users
      setSelectedUsers(project.allocatedUsers && Array.isArray(project.allocatedUsers) ? project.allocatedUsers : []);
      
      setAllocationDialogOpen(true);
    } catch (err) {
      console.error('Error preparing allocation:', err);
      setSnackbar({
        open: true,
        message: 'Failed to prepare user allocation',
        severity: 'error'
      });
    }
  };

  const handleCloseAllocationDialog = () => {
    setAllocationDialogOpen(false);
    setSelectedProject(null);
    setSelectedUsers([]);
    setAvailableUsers([]);
  };

  const handleUserSelectionChange = (event: SelectChangeEvent<string[]>) => {
    const { value } = event.target;
    setSelectedUsers(typeof value === 'string' ? value.split(',') : value);
  };

  const handleSaveAllocation = async () => {
    if (!selectedProject) return;
    
    try {
      await axios.post(`${process.env.REACT_APP_API_URL}/api/projects/allocate`, {
        projectId: selectedProject._id,
        userIds: selectedUsers
      });
      
      // Update local state
      setProjects(projects.map(project => 
        project._id === selectedProject._id 
          ? { ...project, allocatedUsers: selectedUsers } 
          : project
      ));
      
      setSnackbar({
        open: true,
        message: 'Users allocated successfully',
        severity: 'success'
      });
      
      handleCloseAllocationDialog();
    } catch (err) {
      console.error('Error allocating users:', err);
      setSnackbar({
        open: true,
        message: 'Failed to allocate users',
        severity: 'error'
      });
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Admin Dashboard
      </Typography>

      <Paper sx={{ width: '100%', mb: 2 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange} aria-label="admin dashboard tabs">
            <Tab label="Manage Users" />
            <Tab label="Manage Projects" />
            <Tab label="Manage Applications" />
          </Tabs>
        </Box>

        {/* Users Tab */}
        <TabPanel value={tabValue} index={0}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Role</TableCell>
                  <TableCell>Batch</TableCell>
                  <TableCell>Assigned Role</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user._id}>
                    <TableCell>{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.role}</TableCell>
                    <TableCell>{user.batch || 'Not assigned'}</TableCell>
                    <TableCell>{user.assignedRole || 'Not assigned'}</TableCell>
                    <TableCell>
                      <Button 
                        variant="outlined" 
                        size="small" 
                        onClick={() => handleOpenUserDialog(user)}
                      >
                        Assign
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>

        {/* Projects Tab */}
        <TabPanel value={tabValue} index={1}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box sx={{ mb: 2 }}>
            <Button 
              variant="contained" 
              onClick={() => handleOpenProjectDialog()}
            >
              Create New Project
            </Button>
          </Box>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Created At</TableCell>
                  <TableCell>Allocated Users</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project._id}>
                    <TableCell>{project.title}</TableCell>
                    <TableCell>
                      {project.description.length > 100
                        ? `${project.description.substring(0, 100)}...`
                        : project.description}
                    </TableCell>
                    <TableCell>{new Date(project.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {project.allocatedUsers && Array.isArray(project.allocatedUsers) && project.allocatedUsers.length > 0 
                        ? `${project.allocatedUsers.length} users` 
                        : 'None'}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <IconButton 
                          size="small" 
                          onClick={() => handleOpenProjectDialog(project)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton 
                          size="small" 
                          onClick={() => handleDeleteProject(project._id)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                        <Button 
                          variant="outlined" 
                          size="small" 
                          onClick={() => handleOpenAllocationDialog(project)}
                        >
                          Allocate
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>

        {/* Applications Tab */}
        <TabPanel value={tabValue} index={2}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Student</TableCell>
                  <TableCell>Project</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Submitted At</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {applications.map((application) => (
                  <TableRow key={application._id}>
                    <TableCell>{application.userId.name}</TableCell>
                    <TableCell>{application.projectId.title}</TableCell>
                    <TableCell>
                      <Chip 
                        label={application.status} 
                        color={
                          application.status === 'Pending' ? 'warning' :
                          application.status === 'Approved' ? 'info' :
                          application.status === 'Rejected' ? 'error' :
                          'success'
                        } 
                        size="small" 
                      />
                    </TableCell>
                    <TableCell>{new Date(application.submittedAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <FormControl size="small" sx={{ minWidth: 120 }}>
                        <Select
                          value={application.status}
                          onChange={(e) => handleUpdateApplicationStatus(application._id, e.target.value)}
                          displayEmpty
                          size="small"
                        >
                          <MenuItem value="Pending">Pending</MenuItem>
                          <MenuItem value="Approved">Approved</MenuItem>
                          <MenuItem value="Rejected">Rejected</MenuItem>
                          <MenuItem value="Allocated">Allocated</MenuItem>
                        </Select>
                      </FormControl>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>
      </Paper>

      {/* User Assignment Dialog */}
      <Dialog open={userDialogOpen} onClose={handleCloseUserDialog}>
        <DialogTitle>Assign Batch and Role</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              label="Student Name"
              value={selectedUser?.name || ''}
              fullWidth
              disabled
              sx={{ mb: 2 }}
            />
            <TextField
              label="Batch"
              value={userBatch}
              onChange={(e) => setUserBatch(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
            />
            <TextField
              label="Assigned Role"
              value={userRole}
              onChange={(e) => setUserRole(e.target.value)}
              fullWidth
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseUserDialog}>Cancel</Button>
          <Button onClick={handleUpdateUser} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Project Dialog */}
      <Dialog open={projectDialogOpen} onClose={handleCloseProjectDialog}>
        <DialogTitle>
          {editingProject ? 'Edit Project' : 'Create New Project'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              label="Project Title"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
            />
            <TextField
              label="Project Description"
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              fullWidth
              multiline
              rows={4}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseProjectDialog}>Cancel</Button>
          <Button onClick={handleSaveProject} variant="contained">
            {editingProject ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Allocation Dialog */}
      <Dialog open={allocationDialogOpen} onClose={handleCloseAllocationDialog}>
        <DialogTitle>Allocate Users to Project</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <TextField
              label="Project Title"
              value={selectedProject?.title || ''}
              fullWidth
              disabled
              sx={{ mb: 2 }}
            />
            <FormControl fullWidth>
              <InputLabel id="user-allocation-label">Allocated Users</InputLabel>
              <Select
                labelId="user-allocation-label"
                multiple
                value={selectedUsers}
                onChange={handleUserSelectionChange}
                renderValue={(selected) => {
                  const selectedNames = selected.map(userId => {
                    const user = availableUsers.find(u => u._id === userId);
                    return user ? user.name : '';
                  }).join(', ');
                  return selectedNames || 'None selected';
                }}
              >
                {availableUsers.map((user) => (
                  <MenuItem key={user._id} value={user._id}>
                    {user.name} ({user.email})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAllocationDialog}>Cancel</Button>
          <Button onClick={handleSaveAllocation} variant="contained">
            Save Allocation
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

export default AdminDashboard;