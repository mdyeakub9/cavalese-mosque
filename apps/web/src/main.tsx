import '@fontsource-variable/inter';
import '@fontsource-variable/noto-sans-bengali';
import './index.css';
import './lib/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { Spinner } from './components/ui';
import { AuthProvider, useAuth } from './lib/auth';
import { DonorDetailPage } from './pages/DonorDetail';
import { DonorsPage } from './pages/Donors';
import { EntriesPage } from './pages/Entries';
import { HomePage } from './pages/Home';
import { LoginPage } from './pages/Login';
import { MonthDetailPage, MonthsPage } from './pages/Months';
import { CategoriesAdminPage, FundsAdminPage, GroupsAdminPage, MorePage, SettingsAdminPage, UsersAdminPage } from './pages/More';
import { UnpaidPage } from './pages/Unpaid';
import { AuditPage } from './pages/Audit';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 15_000 } },
});

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner className="min-h-dvh items-center" />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/" replace />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter basename="/app">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequireAuth><Layout /></RequireAuth>}>
              <Route index element={<HomePage />} />
              <Route path="entries" element={<EntriesPage />} />
              <Route path="donors" element={<DonorsPage />} />
              <Route path="donors/:id" element={<DonorDetailPage />} />
              <Route path="unpaid" element={<UnpaidPage />} />
              <Route path="months" element={<MonthsPage />} />
              <Route path="months/:year/:month" element={<MonthDetailPage />} />
              <Route path="more" element={<MorePage />} />
              <Route path="admin/users" element={<AdminOnly><UsersAdminPage /></AdminOnly>} />
              <Route path="admin/groups" element={<AdminOnly><GroupsAdminPage /></AdminOnly>} />
              <Route path="admin/categories" element={<AdminOnly><CategoriesAdminPage /></AdminOnly>} />
              <Route path="admin/funds" element={<AdminOnly><FundsAdminPage /></AdminOnly>} />
              <Route path="admin/audit" element={<AdminOnly><AuditPage /></AdminOnly>} />
              <Route path="admin/settings" element={<AdminOnly><SettingsAdminPage /></AdminOnly>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
