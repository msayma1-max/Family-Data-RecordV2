import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { LogOut, Users, Settings, BarChart3, Home, GitBranch, MessageSquare, HeartHandshake, Download, Upload, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { logout, user } = useAuth();

  const navigation = [
    { name: "الرئيسية", href: "/admin/dashboard", icon: Home },
    { name: "المستفيدين", href: "/admin/beneficiaries", icon: Users },
    { name: "الأحياء", href: "/admin/branches", icon: GitBranch },
    { name: "المستخدمين", href: "/admin/users", icon: Settings },
    { name: "الشكاوى", href: "/admin/complaints", icon: MessageSquare },
    { name: "طلبات النقل", href: "/admin/transfer-requests", icon: ArrowLeftRight },
    { name: "أنواع المساعدات", href: "/admin/assistance-types", icon: HeartHandshake },
    { name: "التقارير", href: "/admin/reports", icon: BarChart3 },
  ];

  const dataNavigation = [
    { name: "تصدير البيانات", href: "/admin/export", icon: Download },
    { name: "تغذية البيانات", href: "/admin/import", icon: Upload },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row rtl">
      <aside className="w-full md:w-64 bg-white border-l border-gray-200 flex-shrink-0">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-xl font-bold text-primary">لوحة الإدارة</h1>
          <p className="text-sm text-gray-500 mt-1">{user?.name || user?.username}</p>
        </div>
        <nav className="p-4 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || location.startsWith(item.href + "/");
            return (
              <Link key={item.name} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
                    isActive
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  }`}
                >
                  <item.icon className="h-5 w-5" />
                  {item.name}
                </div>
              </Link>
            );
          })}

          <div className="pt-3 mt-3 border-t border-gray-200 space-y-1">
            <p className="px-3 pb-1 text-xs font-medium text-gray-400">إدارة البيانات</p>
            {dataNavigation.map((item) => {
              const isActive = location === item.href || location.startsWith(item.href + "/");
              return (
                <Link key={item.name} href={item.href}>
                  <div
                    className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
                      isActive
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.name}
                  </div>
                </Link>
              );
            })}
          </div>
        </nav>
        <div className="p-4 border-t border-gray-200 mt-auto md:absolute md:bottom-0 md:w-64">
          <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={logout}>
            <LogOut className="h-5 w-5 ml-2" />
            تسجيل الخروج
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-6 md:p-8 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
