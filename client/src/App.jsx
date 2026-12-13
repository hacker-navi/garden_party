import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { VoterProvider } from './context/VoterContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedAdminRoute } from './components/common/ProtectedAdminRoute';
import { HomeEntryPage } from './pages/public/HomeEntryPage';
import { VotingDashboardPage } from './pages/public/VotingDashboardPage';
import { CategoryDetailsPage } from './pages/public/CategoryDetailsPage';
import { VoteConfirmationPage } from './pages/public/VoteConfirmationPage';
import { PublicResultsPage } from './pages/public/PublicResultsPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { ManageCategoriesPage } from './pages/admin/ManageCategoriesPage';
import { ManageNomineesPage } from './pages/admin/ManageNomineesPage';
import { ManageVotersPage } from './pages/admin/ManageVotersPage';
import { AdminResultsPage } from './pages/admin/AdminResultsPage';
import { AllWinnersPage } from './pages/admin/AllWinnersPage';

export default function App() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <VoterProvider>
          <Routes>
            {/* Public User Voting Portal */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomeEntryPage />} />
              <Route path="/vote" element={<VotingDashboardPage />} />
              <Route path="/vote/category/:id" element={<CategoryDetailsPage />} />
              <Route path="/vote/confirmation" element={<VoteConfirmationPage />} />
              <Route path="/results" element={<PublicResultsPage />} />
            </Route>

            {/* Admin Login */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* Protected Admin Panel */}
            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route index element={<AdminDashboardPage />} />
              <Route path="categories" element={<ManageCategoriesPage />} />
              <Route path="nominees" element={<ManageNomineesPage />} />
              <Route path="voters" element={<ManageVotersPage />} />
              <Route path="results" element={<AdminResultsPage />} />
              <Route path="winners" element={<AllWinnersPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </VoterProvider>
      </AdminAuthProvider>
    </BrowserRouter>
  );
}
