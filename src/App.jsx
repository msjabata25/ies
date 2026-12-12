import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import LanguageProvider from '@/i18n/LanguageProvider';

// Each page is loaded only when visited (Next.js did this automatically).
// This keeps three.js, which only the Events page uses, off the home page.
const Home = lazy(() => import('@/pages/Home'));
const About = lazy(() => import('@/pages/About'));
const Events = lazy(() => import('@/pages/Events'));
const Publications = lazy(() => import('@/pages/Publications'));
const Article = lazy(() => import('@/pages/Article'));
const Team = lazy(() => import('@/pages/Team'));
const Apply = lazy(() => import('@/pages/Apply'));
const NotFound = lazy(() => import('@/pages/NotFound'));

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/events" element={<Events />} />
              <Route path="/publications" element={<Publications />} />
              <Route path="/publications/:slug" element={<Article />} />
              <Route path="/team" element={<Team />} />
              <Route path="/apply" element={<Apply />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </LanguageProvider>
  );
}
