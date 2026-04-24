import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect, useState } from "react";
import NotFound from "@/pages/not-found";

import Layout from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import Connexion from "@/pages/connexion";
import Chauffeurs from "@/pages/chauffeurs";
import ChauffeurDetail from "@/pages/chauffeur-detail";
import Motos from "@/pages/motos";
import MotoDetail from "@/pages/moto-detail";
import Attributions from "@/pages/attributions";
import Paiements from "@/pages/paiements";
import Depenses from "@/pages/depenses";
import Rapports from "@/pages/rapports";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, ...rest }: any) {
  const [location, setLocation] = useLocation();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const auth = localStorage.getItem("motogestion_authed");
    if (!auth) {
      setLocation("/connexion");
    } else {
      setIsAuthenticated(true);
    }
    setIsChecking(false);
  }, [setLocation]);

  if (isChecking) return null;
  if (!isAuthenticated) return null;

  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/connexion" component={Connexion} />
      <Route path="/" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/chauffeurs" component={() => <ProtectedRoute component={Chauffeurs} />} />
      <Route path="/chauffeurs/:id" component={() => <ProtectedRoute component={ChauffeurDetail} />} />
      <Route path="/motos" component={() => <ProtectedRoute component={Motos} />} />
      <Route path="/motos/:id" component={() => <ProtectedRoute component={MotoDetail} />} />
      <Route path="/attributions" component={() => <ProtectedRoute component={Attributions} />} />
      <Route path="/paiements" component={() => <ProtectedRoute component={Paiements} />} />
      <Route path="/depenses" component={() => <ProtectedRoute component={Depenses} />} />
      <Route path="/rapports" component={() => <ProtectedRoute component={Rapports} />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
