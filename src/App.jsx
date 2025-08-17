import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SidebarProvider } from './contexts/SidebarContext';
import { ThemeProvider } from './contexts/ThemeContext';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ClassManagement from './pages/ClassManagement';
import StudentManagement from './pages/StudentManagement';
import StudentRegistration from './pages/StudentRegistration';
import TeacherRegistration from './pages/TeacherRegistration';
import TeacherManagement from './pages/TeacherManagement';
import AuthLogsTemp from './pages/AuthLogsTemp';
import Upgrade from './pages/Upgrade';
import Settings from './pages/Settings';
import GradesManagement from './pages/GradesManagement';

// Components
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <div className="min-h-screen bg-white dark:bg-gray-900 transition-colors duration-300">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            {/* Dashboard Routes */}
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <Dashboard />
                  </SidebarProvider>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/classes" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <ClassManagement />
                  </SidebarProvider>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/add" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <TeacherRegistration />
                  </SidebarProvider>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/students" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <StudentManagement />
                  </SidebarProvider>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/add-student" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <StudentRegistration />
                  </SidebarProvider>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/teachers" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <TeacherManagement />
                  </SidebarProvider>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/auth-logs" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <AuthLogsTemp />
                  </SidebarProvider>
                </ProtectedRoute>
              } 
            />
            {/* Pages supplémentaires */}
            <Route 
              path="/upgrade"
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <Upgrade />
                  </SidebarProvider>
                </ProtectedRoute>
              }
            />
            <Route 
              path="/settings" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <Settings />
                  </SidebarProvider>
                </ProtectedRoute>
              }
            />
            
            {/* Route unique pour la gestion des notes (SPA) */}
            <Route 
              path="/grades" 
              element={
                <ProtectedRoute>
                  <SidebarProvider>
                    <GradesManagement />
                  </SidebarProvider>
                </ProtectedRoute>
              }
            />
            {/* Redirect legacy paths with /dashboard prefix */}
            <Route path="/dashboard/classes" element={<Navigate to="/classes" replace />} />
            <Route path="/dashboard/students/add" element={<Navigate to="/add-student" replace />} />
            <Route path="/dashboard/teachers/add" element={<Navigate to="/add" replace />} />
            <Route path="/dashboard/students" element={<Navigate to="/students" replace />} />
          </Routes>
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
