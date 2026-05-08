import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import Library from "./pages/Library";
import Publish from "./pages/Publish";
import Lots from "./pages/Lots";
import ActivityLog from "./pages/ActivityLog";
import Chats from "./pages/Chats";
import Home from "./pages/Home";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard">
        <DashboardLayout>
          <Dashboard />
        </DashboardLayout>
      </Route>
      <Route path="/settings">
        <DashboardLayout>
          <Settings />
        </DashboardLayout>
      </Route>
      <Route path="/library">
        <DashboardLayout>
          <Library />
        </DashboardLayout>
      </Route>
      <Route path="/publish">
        <DashboardLayout>
          <Publish />
        </DashboardLayout>
      </Route>
      <Route path="/lots">
        <DashboardLayout>
          <Lots />
        </DashboardLayout>
      </Route>
      <Route path="/activity">
        <DashboardLayout>
          <ActivityLog />
        </DashboardLayout>
      </Route>
      <Route path="/chats">
        <DashboardLayout>
          <Chats />
        </DashboardLayout>
      </Route>
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster theme="dark" position="top-right" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
