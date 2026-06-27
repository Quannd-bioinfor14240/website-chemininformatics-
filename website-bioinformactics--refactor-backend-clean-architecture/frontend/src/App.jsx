import { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const Browse = lazy(() => import('./pages/Browse.jsx'));
const MajonosideDetails = lazy(() => import('./pages/MajonosideDetails.jsx'));
const ADMETPrediction = lazy(() => import('./pages/ADMETPrediction.jsx'));
const Download = lazy(() => import('./pages/Download.jsx'));
const Background = lazy(() => import('./pages/Background.jsx'));
const NetworkPharmacology = lazy(() => import('./pages/NetworkPharmacology.jsx'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 rounded-full border-2 border-electric-blue border-t-transparent animate-spin" />
        <span className="font-mono text-xs text-muted-data">Loading module…</span>
      </div>
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: 'easeOut' }}
        className="w-full h-full"
      >
        <Suspense fallback={<PageLoader />}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/browse" element={<Browse />} />
            <Route path="/browse/bioactivities" element={<Browse />} />
            <Route path="/browse/protein-targets" element={<Browse />} />
            <Route path="/browse/docking" element={<Browse />} />
            <Route path="/browse/target-mappings" element={<Browse />} />
            <Route path="/compound/:compoundId" element={<MajonosideDetails />} />
            <Route path="/admet" element={<ADMETPrediction />} />
            <Route path="/admet/swiss" element={<ADMETPrediction />} />
            <Route path="/download" element={<Download />} />
            <Route path="/background" element={<Background />} />
            <Route path="/network-pharmacology" element={<NetworkPharmacology />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-background flex flex-col pt-18 relative overflow-x-hidden">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <Navbar />

      <main
        id="main-content"
        className="flex-grow max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10"
      >
        <AnimatedRoutes />
      </main>

      <Footer />
    </div>
  );
}
