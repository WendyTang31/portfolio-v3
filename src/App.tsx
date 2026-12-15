import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { HomePage } from "./pages/HomePage";
import { ContactPage } from "./pages/ContactPage";
import { BirdbotCaseStudy } from "./pages/BirdbotCaseStudy";
import { RoverCaseStudy } from "./pages/RoverCaseStudy";
import { HavenCaseStudy } from "./pages/HavenCaseStudy";
import { BirdFeetCaseStudy } from "./pages/BirdFeetCaseStudy";
import { AliasCaseStudy } from "./pages/AliasCaseStudy";
import { AliasGate } from "./components/alias/AliasGate";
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
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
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
      <Analytics />
    </BrowserRouter>
  );
}
