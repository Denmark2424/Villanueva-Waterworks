import { useNavigate, type NavigateFunction, useLocation } from "react-router-dom";
import { useRoutes } from "react-router-dom";
import { useEffect, Suspense } from "react";
import { AnimatePresence } from "framer-motion";
import routes from "./config";
import PageTransition from "../components/common/PageTransition";

let navigateResolver: (navigate: ReturnType<typeof useNavigate>) => void;

declare global {
  interface Window {
    REACT_APP_NAVIGATE: ReturnType<typeof useNavigate>;
  }
}

export const navigatePromise = new Promise<NavigateFunction>((resolve) => {
  navigateResolver = resolve;
});

export function AppRoutes() {
  const location = useLocation();
  const element = useRoutes(routes);
  const navigate = useNavigate();

  useEffect(() => {
    window.REACT_APP_NAVIGATE = navigate;
    navigateResolver(window.REACT_APP_NAVIGATE);
  });

  return (
    <AnimatePresence mode= "wait" >
    <Suspense fallback={
    <div className="flex min-h-screen items-center justify-center bg-gray-50" >
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-aqua" > </div>
        </div>
  }>
    <PageTransition key={ location.pathname }>
      { element }
      </PageTransition>
      </Suspense>
      </AnimatePresence>
  );
}
