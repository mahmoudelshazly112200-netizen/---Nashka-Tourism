import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { HomePage } from './pages/Home/HomePage';
import { FirestoreErrorBoundary } from './components/common/FirestoreErrorBoundary';
import {
  initializeTrackingSession,
  trackPageView,
  trackViewContent,
} from './tracking/trackingManager';

const ApplyPage = lazy(() =>
  import('./pages/Apply/ApplyPage').then((m) => ({ default: m.ApplyPage }))
);
const TrackPage = lazy(() =>
  import('./pages/Track/TrackPage').then((m) => ({ default: m.TrackPage }))
);
const AdminPage = lazy(() =>
  import('./pages/Admin/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const FaqPage = lazy(() =>
  import('./pages/Faq/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const ContactPage = lazy(() =>
  import('./pages/Contact/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const ElectronicTouristVisaPage = lazy(() =>
  import('./pages/ElectronicTouristVisa/ElectronicTouristVisaPage').then((m) => ({
    default: m.ElectronicTouristVisaPage,
  }))
);
const UmrahVisaPage = lazy(() =>
  import('./pages/Umrah/UmrahVisaPage').then((m) => ({ default: m.UmrahVisaPage }))
);
const CrmPortalPage = lazy(() =>
  import('./pages/Crm/CrmPortalPage').then((m) => ({ default: m.CrmPortalPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="min-h-[60vh] flex items-center justify-center bg-[var(--color-surface-canvas)] p-6"
    >
      <div className="flex flex-col items-center gap-3">
        <div
          className="w-8 h-8 rounded-full border-2 border-[var(--color-border-subtle)] border-t-[var(--color-primary)] animate-spin"
          aria-hidden="true"
        />
        <p className="font-cairo text-sm font-semibold text-[var(--color-text-secondary)]">
          جاري تحميل الصفحة...
        </p>
      </div>
    </div>
  );
}

function TrackingRouteObserver() {
  const { pathname, search } = useLocation();
  const initializedRef = React.useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      initializeTrackingSession(pathname, search);
    }

    trackPageView(pathname, search);
    trackViewContent(pathname);
  }, [pathname, search]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <TrackingRouteObserver />
      <FirestoreErrorBoundary>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route
              path="/saudi-electronic-tourist-visa"
              element={<ElectronicTouristVisaPage />}
            />
            <Route path="/umrah-visa" element={<UmrahVisaPage />} />
            <Route path="/apply" element={<ApplyPage />} />
            <Route path="/track" element={<TrackPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/admin/*" element={<AdminPage />} />
            <Route path="/crm/*" element={<CrmPortalPage />} />
            <Route path="/ops/*" element={<Navigate to="/crm" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </FirestoreErrorBoundary>
    </BrowserRouter>
  );
}


