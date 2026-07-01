import { Switch, Route, Redirect, Router as WouterRouter } from "wouter";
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
import Register from "@/pages/register";
import NotFound from "@/pages/not-found";

import AdminDashboard from "@/pages/admin/dashboard";
import AdminBeneficiaries from "@/pages/admin/beneficiaries";
import AdminBranches from "@/pages/admin/branches";
import AdminUsers from "@/pages/admin/users";
import AdminComplaints from "@/pages/admin/complaints";
import AdminAssistanceTypes from "@/pages/admin/assistance-types";
import AdminReports from "@/pages/admin/reports";
import AdminTransferRequests from "@/pages/admin/transfer-requests";

import BranchDashboard from "@/pages/branch/dashboard";
import BeneficiaryProfile from "@/pages/shared/beneficiary-profile";
import ExportBeneficiariesPage from "@/pages/shared/export-beneficiaries";
import ImportBeneficiariesPage from "@/pages/shared/import-beneficiaries";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/admin-login" component={AdminLogin} />
      <Route path="/branch-login" component={BranchLogin} />
      <Route path="/register"><Register mode="neighborhood" /></Route>
      <Route path="/register-shelter"><Register mode="shelter" /></Route>
      <Route path="/login"><Redirect to="/" /></Route>
      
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
      <Route path="/admin/transfer-requests">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <AdminTransferRequests />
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
      <Route path="/admin/export">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <ExportBeneficiariesPage isAdmin />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/import">
        <ProtectedRoute allowedRoles={["admin"]}>
          <AdminLayout>
            <ImportBeneficiariesPage isAdmin />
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
      <Route path="/branch/export">
        <ProtectedRoute allowedRoles={["branch_manager"]}>
          <BranchLayout>
            <ExportBeneficiariesPage />
          </BranchLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/branch/import">
        <ProtectedRoute allowedRoles={["branch_manager"]}>
          <BranchLayout>
            <ImportBeneficiariesPage />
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
