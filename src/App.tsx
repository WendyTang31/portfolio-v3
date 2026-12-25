import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { HomePage } from "./pages/HomePage";
const ContactPage = lazy(() => import("./pages/ContactPage").then(m => ({default:m.ContactPage})));
const BirdbotCaseStudy = lazy(() => import("./pages/BirdbotCaseStudy").then(m => ({default:m.BirdbotCaseStudy})));
const RoverCaseStudy = lazy(() => import("./pages/RoverCaseStudy").then(m => ({default:m.RoverCaseStudy})));
const HavenCaseStudy = lazy(() => import("./pages/HavenCaseStudy").then(m => ({default:m.HavenCaseStudy})));
const BirdFeetCaseStudy = lazy(() => import("./pages/BirdFeetCaseStudy").then(m => ({default:m.BirdFeetCaseStudy})));
const AliasCaseStudy = lazy(() => import("./pages/AliasCaseStudy").then(m => ({default:m.AliasCaseStudy})));
const AliasGate = lazy(() => import("./components/alias/AliasGate").then(m => ({default:m.AliasGate})));
import { GooseGate } from "./pages/GooseGate";

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.replace("#", "");
      const timer = setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
      return () => clearTimeout(timer);
    }
    window.scrollTo({top:0,behavior:"instant"});
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div role="status" className="grid min-h-screen place-items-center">Loading…</div>}>
      <ScrollManager />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/projects/birdbot" element={<BirdbotCaseStudy />} />
        <Route path="/projects/rover" element={<RoverCaseStudy />} />
        <Route path="/projects/haven" element={<HavenCaseStudy />} />
        <Route path="/projects/bird-feet" element={<BirdFeetCaseStudy />} />
        <Route path="/projects/goose" element={<GooseGate />} />
        <Route
          path="/projects/alias"
          element={
            <AliasGate>
              <AliasCaseStudy />
            </AliasGate>
          }
        />
      </Routes>
      </Suspense>
      <Analytics />
    </BrowserRouter>
  );
}
