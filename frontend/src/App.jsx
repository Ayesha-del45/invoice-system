import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { SyncProvider } from './context/SyncContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';

// Component Guards & Layouts
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import Layout from './components/layout/Layout.jsx';

// Screens
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CreateVisit from './pages/CreateVisit.jsx';
import EditVisit from './pages/EditVisit.jsx';
import Queue from './pages/Queue.jsx';
import FailedSync from './pages/FailedSync.jsx';
import AdminVisits from './pages/AdminVisits.jsx';
import AgentActivity from './pages/AgentActivity.jsx';
import SyncMonitoring from './pages/SyncMonitoring.jsx';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SyncProvider>
          <Router>
            <Routes>
              {/* Public Authentications */}
              <Route path="/login" element={<Login />} />

              {/* Secure App Layout Shell */}
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <Layout>
                      <Routes>
                        {/* Universal Dashboard Router (routes appropriately by user role) */}
                        <Route path="/" element={<Dashboard />} />

                        {/* Field Agent Scheduled Operations */}
                        <Route
                          path="/create-visit"
                          element={
                            <ProtectedRoute allowedRoles={['field_agent']}>
                              <CreateVisit />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/edit-visit/:id"
                          element={
                            <ProtectedRoute allowedRoles={['field_agent']}>
                              <EditVisit />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/queue"
                          element={
                            <ProtectedRoute allowedRoles={['field_agent']}>
                              <Queue />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/failed-sync"
                          element={
                            <ProtectedRoute allowedRoles={['field_agent']}>
                              <FailedSync />
                            </ProtectedRoute>
                          }
                        />

                        {/* Admin Coordinator Operations */}
                        <Route
                          path="/admin/visits"
                          element={
                            <ProtectedRoute allowedRoles={['admin']}>
                              <AdminVisits />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/admin/agents"
                          element={
                            <ProtectedRoute allowedRoles={['admin']}>
                              <AgentActivity />
                            </ProtectedRoute>
                          }
                        />
                        <Route
                          path="/admin/sync-logs"
                          element={
                            <ProtectedRoute allowedRoles={['admin']}>
                              <SyncMonitoring />
                            </ProtectedRoute>
                          }
                        />

                        {/* Catch-all fallback redirect */}
                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Routes>
                    </Layout>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Router>
        </SyncProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
