import { ReactNode, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: string[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        if (allowedRoles?.includes("admin") && !allowedRoles?.includes("branch_manager")) {
          setLocation("/admin-login");
        } else if (allowedRoles?.includes("branch_manager") && !allowedRoles?.includes("admin")) {
          setLocation("/branch-login");
        } else {
          setLocation("/");
        }
      } else if (allowedRoles && !allowedRoles.includes(user.role)) {
        if (user.role === "admin") setLocation("/admin/dashboard");
        else if (user.role === "branch_manager") setLocation("/branch/dashboard");
        else setLocation("/");
      }
    }
  }, [user, isLoading, setLocation, allowedRoles]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
