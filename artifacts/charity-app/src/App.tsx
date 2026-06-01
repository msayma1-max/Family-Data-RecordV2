import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth";
import { ProtectedRoute } from "@/components/protected-route";
import { AdminLayout } from "@/components/layout/admin-layout";
import { BranchLayout } from "@/components/layout/branch-layout";

import LandingPage from "@/pages/landing";
import AdminLogin from "@/pages/admin-login";
import BranchLogin from "@/pages/branch-login";
import Inquiry from "@/pages/inquiry";
import Register from "@/pages/register";
import NotFound from "@/pages/not-found";

import AdminDashboard from "@/pages/admin/dashboard";
import AdminBeneficiaries from "@/pages/admin/beneficiaries";
import AdminBranches from "@/pages/admin/branches";
import AdminUsers from "@/pages/admin/users";
import AdminComplaints from "@/pages/admin/complaints";
import AdminAssistanceTypes from "@/pages/admin/assistance-types";
import AdminReports from "@/pages/admin/reports";

import BranchDashboard from "@/pages/branch/dashboard";
import BeneficiaryProfile from "@/pages/shared/beneficiary-profile";

const queryClient = new QueryClient();

// Placeholder for remaining components
const Placeholder = ({ title }: { title: string }) => (
  <div className="p-8 border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center min-h-[400px]">
    <h2 className="text-2xl font-bold text-gray-400">{title} - قريباً</h2>
  </div>
);

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/admin-login" component={AdminLogin} />
      <Route path="/branch-login" component={BranchLogin} />
      <Route path="/inquiry" component={Inquiry} />
      <Route path="/register" component={Register} />
      
      {/* Admin Routes */}
      <Route path="/admin/dashboard">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminDashboard />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/beneficiaries">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminBeneficiaries />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/branches">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminBranches />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminUsers />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/complaints">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminComplaints />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/assistance-types">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminAssistanceTypes />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/reports">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminReports />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/beneficiary/:id">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <BeneficiaryProfile />
          </AdminLayout>
        </ProtectedRoute>
      </Route>

      {/* Branch Routes */}
      <Route path="/branch/dashboard">
        <ProtectedRoute allowedRoles={["branch_manager"]}>
          <BranchLayout>
            <BranchDashboard />
          </BranchLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/branch/beneficiary/:id">
        <ProtectedRoute allowedRoles={["branch_manager", "admin"]}>
          <BranchLayout>
            <BeneficiaryProfile />
          </BranchLayout>
        </ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
