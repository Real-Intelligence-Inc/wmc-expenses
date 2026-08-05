import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import MobileLayout from "@/components/MobileLayout";
import Dashboard from "@/pages/Dashboard";
import Capture from "@/pages/Capture";
import Cards from "@/pages/Cards";
import Expenses from "@/pages/Expenses";
import SettingsPage from "@/pages/SettingsPage";
import Login from "@/pages/Login";
import UserGuide from "@/pages/UserGuide";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  <MobileLayout>
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/capture" element={<Capture />} />
                      <Route path="/cards" element={<Cards />} />
                      <Route path="/expenses" element={<Expenses />} />
                      <Route path="/settings" element={<SettingsPage />} />
                      <Route path="/guide" element={<UserGuide />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </MobileLayout>
                </ProtectedRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
