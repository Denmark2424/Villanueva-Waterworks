
import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

const HomePage = lazy(() => import('../pages/home/page'));
const SubmitReportPage = lazy(() => import('../pages/submit-report/page'));
const PublicReportsPage = lazy(() => import('../pages/public-reports/page'));
const PublicChartPage = lazy(() => import('../pages/public-chart/page'));
const AboutPage = lazy(() => import('../pages/about/page'));
const FAQsPage = lazy(() => import('../pages/faqs/page'));
const LoginPage = lazy(() => import('../pages/login/page'));
const AdminOverviewPage = lazy(() => import('../pages/admin/overview/page'));
const AdminReportsPage = lazy(() => import('../pages/admin/reports/page'));
const AdminInterruptionsPage = lazy(() => import('../pages/admin/interruptions/page'));
const AdminReportChartPage = lazy(() => import('../pages/admin/report-chart/page'));
const AdminSMSPage = lazy(() => import('../pages/admin/sms/page'));
const AdminSettingsPage = lazy(() => import('../pages/admin/settings/page'));
const NotFound = lazy(() => import('../pages/NotFound'));
import ProtectedRoute from '../components/ProtectedRoute';

const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/r3p0rt5ubm1t',
    element: <SubmitReportPage />,
  },
  {
    path: '/v13w7r3p0rt5',
    element: <PublicReportsPage />,
  },
  {
    path: '/v13w-ch4rt5',
    element: <PublicChartPage />,
  },
  {
    path: '/1nf04b0ut',
    element: <AboutPage />,
  },
  {
    path: '/h3lp9u1d3',
    element: <FAQsPage />,
  },
  {
    path: '/4cc355l0g1n',
    element: <LoginPage />,
  },
  {
    path: '/4dm1n7p4n3l',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminOverviewPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/4dm1n7p4n3l/m4n4g3r3p0rt5',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminReportsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/4dm1n7p4n3l/ch4rt5v13w',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminReportChartPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/4dm1n7p4n3l/1nt3rrupt10n5',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminInterruptionsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/4dm1n7p4n3l/5m5n0t1fy',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminSMSPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/4dm1n7p4n3l/53tt1ng5',
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminSettingsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '*',
    element: <NotFound />,
  },
];

export default routes;
