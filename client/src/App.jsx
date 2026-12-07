import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import GuestRoute from './components/GuestRoute';
import HomePage from './pages/HomePage';
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const IssuesPage = lazy(() => import('./pages/IssuesPage'));
const IssueDetailPage = lazy(() => import('./pages/IssueDetailPage'));
const BookmarksPage = lazy(() => import('./pages/BookmarksPage'));
const MyContributionsPage = lazy(() => import('./pages/MyContributionsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const PullRequestsPage = lazy(() => import('./pages/PullRequestsPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const NewProjectPage = lazy(() => import('./pages/NewProjectPage'));
const OrganizationsPage = lazy(() => import('./pages/OrganizationsPage'));
const RecommendedPage = lazy(() => import('./pages/RecommendedPage'));
const FirstContributionGuidePage = lazy(() => import('./pages/FirstContributionGuidePage'));
import RouteSeo from './components/RouteSeo';

export default function App() {
  return (
    <>
      <RouteSeo />
      <Suspense fallback={<p className="py-20 text-center text-slate-500">Loading page…</p>}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<HomePage />} />
            <Route path="guides/first-open-source-contribution" element={<FirstContributionGuidePage />} />

            {/* Public: issues visible to everyone */}
            <Route path="issues" element={<IssuesPage />} />
            <Route path="issues/:owner/:repo/:number" element={<IssueDetailPage />} />

            <Route element={<GuestRoute />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="bookmarks" element={<BookmarksPage />} />
              <Route path="my-contributions" element={<MyContributionsPage />} />
              <Route path="users/:username" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="pull-requests" element={<PullRequestsPage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="projects/:id" element={<ProjectDetailPage />} />
              <Route path="organizations" element={<OrganizationsPage />} />
              <Route path="recommended" element={<RecommendedPage />} />
              <Route element={<ProtectedRoute roles={['maintainer', 'admin']} />}>
                <Route path="projects/new" element={<NewProjectPage />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
