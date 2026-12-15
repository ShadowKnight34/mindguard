import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter } from 'react-router';
import { Root } from './components/Root';
import { ProtectedRoute } from './components/ProtectedRoute';

function lazyPage<T extends Record<string, unknown>>(
  loader: () => Promise<T>,
  exportName: keyof T
) {
  const LazyComponent = lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] as ComponentType };
  });

  return function SuspendedRoute() {
    return (
      <Suspense
        fallback={
          <div className="min-h-[40vh] flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
          </div>
        }
      >
        <LazyComponent />
      </Suspense>
    );
  };
}

const Landing = lazyPage(() => import('./components/Landing'), 'Landing');
const Dashboard = lazyPage(() => import('./components/Dashboard'), 'Dashboard');
const CheckIn = lazyPage(() => import('./components/CheckIn'), 'CheckIn');
const MoodCalendar = lazyPage(() => import('./components/MoodCalendar'), 'MoodCalendar');
const MoodHistory = lazyPage(() => import('./components/MoodHistory'), 'MoodHistory');
const SmartJournal = lazyPage(() => import('./components/SmartJournal'), 'SmartJournal');
const AICompanion = lazyPage(() => import('./components/AICompanion'), 'AICompanion');
const WellnessToolkit = lazyPage(() => import('./components/WellnessToolkit'), 'WellnessToolkit');
const SelfCarePlan = lazyPage(() => import('./components/SelfCarePlan'), 'SelfCarePlan');
const Reports = lazyPage(() => import('./components/Reports'), 'Reports');
const Resources = lazyPage(() => import('./components/Resources'), 'Resources');
const Settings = lazyPage(() => import('./components/Settings'), 'Settings');
const About = lazyPage(() => import('./components/About'), 'About');
const Login = lazyPage(() => import('./components/Login'), 'Login');
const SignUp = lazyPage(() => import('./components/SignUp'), 'SignUp');
const ResetPassword = lazyPage(() => import('./components/ResetPassword'), 'ResetPassword');
const PrivacyPolicy = lazyPage(() => import('./components/PrivacyPolicy'), 'PrivacyPolicy');
const NotFound = lazyPage(() => import('./components/NotFound'), 'NotFound');

export const router = createBrowserRouter([
  { path: '/', Component: Landing },
  { path: '/login', Component: Login },
  { path: '/signup', Component: SignUp },
  { path: '/reset-password', Component: ResetPassword },
  { path: '/resources', Component: Resources },
  { path: '/privacy', Component: PrivacyPolicy },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Root />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', Component: Dashboard },
      { path: 'check-in', Component: CheckIn },
      { path: 'calendar', Component: MoodCalendar },
      { path: 'history', Component: MoodHistory },
      { path: 'journal', Component: SmartJournal },
      { path: 'companion', Component: AICompanion },
      { path: 'wellness', Component: WellnessToolkit },
      { path: 'self-care', Component: SelfCarePlan },
      { path: 'reports', Component: Reports },
      { path: 'settings', Component: Settings },
      { path: 'about', Component: About },
      { path: '*', Component: NotFound },
    ],
  },
]);
