import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Heart, Users, Building, ShieldCheck } from "lucide-react";

export default function LandingPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-gray-50 text-right font-sans" dir="rtl">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Heart className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-gray-900">إغاثة حي الشاطئ الشمالي والنصر</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-extrabold text-gray-900 mb-4">بوابة الخدمات الإلكترونية</h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            منصة متكاملة لإدارة المستفيدين والمساعدات بفعالية وشفافية لخدمة المجتمع
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* المستفيد */}
          <Dialog>
            <DialogTrigger asChild>
              <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all group">
                <CardHeader className="text-center">
                  <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                  <CardTitle className="text-2xl">بوابة المستفيدين</CardTitle>
                  <CardDescription className="text-base mt-2">
                    تسجيل ملف جديد أو الاستعلام عن حالة ملفك والمساعدات
                  </CardDescription>
                </CardHeader>
              </Card>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md text-right" dir="rtl">
              <DialogHeader>
                <DialogTitle className="text-2xl">بوابة المستفيدين</DialogTitle>
                <DialogDescription>
                  يرجى اختيار الخدمة المطلوبة
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 gap-4 py-6">
                <Button size="lg" className="w-full text-lg h-16" onClick={() => setLocation('/register')}>
                  تسجيل ملف جديد
                </Button>
                <Button size="lg" variant="outline" className="w-full text-lg h-16" onClick={() => setLocation('/inquiry')}>
                  استعلام عن ملف
                </Button>
                <Button size="lg" variant="outline" className="w-full text-lg h-16" onClick={() => setLocation('/payment-account')}>
                  إضافة حساب لاستلام المساعدات
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* الأحياء */}
          <Link href="/branch-login">
            <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all group h-full">
              <CardHeader className="text-center">
                <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <Building className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-2xl">بوابة الأحياء</CardTitle>
                <CardDescription className="text-base mt-2">
                  تسجيل دخول مدراء الأحياء لإدارة ملفات المستفيدين في مناطقهم
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          {/* الإدارة */}
          <Link href="/admin-login">
            <Card className="cursor-pointer hover:border-primary hover:shadow-md transition-all group h-full">
              <CardHeader className="text-center">
                <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <ShieldCheck className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-2xl">بوابة الإدارة</CardTitle>
                <CardDescription className="text-base mt-2">
                  تسجيل دخول الإدارة العليا للنظام والتقارير
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      </main>
    </div>
  );
}
