import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import ErrorBoundary from './components/ui/ErrorBoundary';
import JsonLd from './components/ui/JsonLd';
import PageLoader from './components/ui/PageLoader';
import PageMeta from './components/ui/PageMeta';
import SiteAnalytics from './components/ui/Analytics';
import Footer from './components/layout/Footer';
import Header from './components/layout/Header';
import FloatingContact from './components/ui/FloatingContact';
import FloatingLangToggle from './components/ui/FloatingLangToggle';
import LeadCaptureModal from './components/ui/LeadCaptureModal';
import { TranslationProvider, useTranslation } from './i18n';
import { Analytics } from '@vercel/analytics/react';

const AreaDetailPage = lazy(() => import('./pages/AreaDetailPage'));
const AreasPage = lazy(() => import('./pages/AreasPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const TeamPage = lazy(() => import('./pages/TeamPage'));

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Instant jump on route change — animating a full-page scroll on
    // navigation is slow and disorienting, especially on long pages.
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    const backButtonHandler = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (location.pathname === '/') {
        CapApp.exitApp();
      } else if (canGoBack) {
        navigate(-1);
      } else {
        CapApp.exitApp();
      }
    });

    return () => {
      backButtonHandler.then(h => h.remove());
    };
  }, [location.pathname, navigate]);

  return (
    <div className="min-h-screen bg-section-bg text-charcoal">
      <a href="#main-content" className="skip-link">
        {t('a11y.skipToContent')}
      </a>
      <ScrollToTop />
      <PageMeta />
      <JsonLd />
      <SiteAnalytics />
      <Header />
      <main id="main-content" className="pt-24">
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
              <Route path="/areas" element={<AreasPage />} />
              <Route path="/areas/:areaId" element={<AreaDetailPage />} />
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:postId" element={<BlogPostPage />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <FloatingContact />
      <FloatingLangToggle />
      <LeadCaptureModal />
      <Analytics />
    </div>
  );
}

export default function App() {
  return (
    <TranslationProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </TranslationProvider>
  );
}
