import { Navigate, Route, Routes } from 'react-router-dom';
import AuthProvider from './auth/AuthProvider.jsx';
import ProtectedRoute from './auth/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import IncidentDetailPage from './pages/IncidentDetailPage.jsx';
import IncidentNewPage from './pages/IncidentNewPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MaintenanceInboxPage from './pages/MaintenanceInboxPage.jsx';
import MyIncidentsPage from './pages/MyIncidentsPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AuthProvider />}>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/incidents/new" element={<IncidentNewPage />} />
          <Route path="/incidents/mine" element={<MyIncidentsPage />} />
          <Route path="/incidents/:id" element={<IncidentDetailPage />} />
          <Route path="/maintenance" element={<MaintenanceInboxPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
