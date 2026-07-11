import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RequireRole } from './components/RequireRole';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { RequestsListPage } from './pages/RequestsListPage';
import { RequestDetailPage } from './pages/RequestDetailPage';
import { ItemBuilderPage } from './pages/ItemBuilderPage';
import { BrandsPage } from './pages/BrandsPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';
import { AccountPage } from './pages/AccountPage';
import { AttachmentsPage } from './pages/AttachmentsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/requests" element={<RequestsListPage />} />
        <Route path="/requests/:requestId" element={<RequestDetailPage />} />
        <Route path="/requests/:requestId/items/new" element={<ItemBuilderPage />} />
        <Route path="/requests/:requestId/items/:itemId" element={<ItemBuilderPage />} />
        <Route
          path="/brands"
          element={
            <RequireRole min="admin">
              <BrandsPage />
            </RequireRole>
          }
        />
        <Route
          path="/attachments"
          element={
            <RequireRole min="admin">
              <AttachmentsPage />
            </RequireRole>
          }
        />
        <Route path="/account" element={<AccountPage />} />
        <Route
          path="/users"
          element={
            <RequireRole min="admin">
              <UsersPage />
            </RequireRole>
          }
        />
        <Route
          path="/settings"
          element={
            <RequireRole min="admin">
              <SettingsPage />
            </RequireRole>
          }
        />
      </Route>
      <Route path="/" element={<Navigate to="/requests" replace />} />
      <Route path="/specs" element={<Navigate to="/requests" replace />} />
      <Route path="*" element={<Navigate to="/requests" replace />} />
    </Routes>
  );
}
