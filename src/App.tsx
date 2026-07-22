import '@/lib/sentry';
import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ErrorBusProvider } from '@/components/ErrorBus';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import RessourcenLinksPage from '@/pages/RessourcenLinksPage';
import RessourcenLinksDetailPage from '@/pages/RessourcenLinksDetailPage';
import KategorienPage from '@/pages/KategorienPage';
import KategorienDetailPage from '@/pages/KategorienDetailPage';
import PublicFormRessourcenLinks from '@/pages/public/PublicForm_RessourcenLinks';
import PublicFormKategorien from '@/pages/public/PublicForm_Kategorien';
// <public:imports>
// </public:imports>
// <custom:imports>
// </custom:imports>

export default function App() {
  return (
    <ErrorBoundary>
      <ErrorBusProvider>
        <HashRouter>
          <ActionsProvider>
            <Routes>
              <Route path="public/69f06f42d4cb624f8b27035e" element={<PublicFormRessourcenLinks />} />
              <Route path="public/69f06f3e3a813fc677f868d1" element={<PublicFormKategorien />} />
              {/* <public:routes> */}
              {/* </public:routes> */}
              <Route element={<Layout />}>
                <Route index element={<DashboardOverview />} />
                <Route path="ressourcen-links" element={<RessourcenLinksPage />} />
                <Route path="ressourcen-links/:id" element={<RessourcenLinksDetailPage />} />
                <Route path="kategorien" element={<KategorienPage />} />
                <Route path="kategorien/:id" element={<KategorienDetailPage />} />
                <Route path="admin" element={<AdminPage />} />
                {/* <custom:routes> */}
                {/* </custom:routes> */}
              </Route>
            </Routes>
          </ActionsProvider>
        </HashRouter>
      </ErrorBusProvider>
    </ErrorBoundary>
  );
}
