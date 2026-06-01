import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCreateBeneficiary, useListBranches } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { ArrowRight, CheckCircle2 } from "lucide-react";

// Note: In a real app we'd add complex Zod validation. Keeping it simpler here for speed while maintaining types.
export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { data: branches } = useListBranches();
  const createBeneficiary = useCreateBeneficiary();
  
  const [successFileNumber, setSuccessFileNumber] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries()) as any;
    
    // Formatting specifics
    if (data.branchId) data.branchId = Number(data.branchId);
    if (data.familyMembersCount) data.familyMembersCount = Number(data.familyMembersCount);
    else data.familyMembersCount = 1;
    
    try {
      const result = await createBeneficiary.mutateAsync({ data });
      setSuccessFileNumber(result.fileNumber);
      window.scrollTo(0,0);
    } catch (error) {
      toast({
        title: "خطأ في التسجيل",
        description: "يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى",
        variant: "destructive"
      });
    }
  };

  if (successFileNumber) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 rtl">
        <Card className="w-full max-w-lg text-center">
          <CardContent className="pt-10 pb-8 space-y-6">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">تم تسجيل الملف بنجاح</h2>
            <p className="text-gray-600">
              تم استلام طلبك وهو الآن قيد المراجعة. يرجى الاحتفاظ برقم الملف التالي للاستعلام لاحقاً:
            </p>
            <div className="bg-gray-100 p-4 rounded-lg font-mono text-3xl font-bold tracking-wider text-primary">
              {successFileNumber}
            </div>
            <div className="pt-4 flex gap-4 justify-center">
              <Link href="/">
                <Button variant="outline">العودة للرئيسية</Button>
              </Link>
              <Link href="/inquiry">
                <Button>الاستعلام عن الملف</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 rtl py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <Link href="/">
          <Button variant="ghost" className="mb-6">
            <ArrowRight className="ml-2 h-4 w-4" />
            العودة للرئيسية
          </Button>
        </Link>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">تسجيل مستفيد جديد</CardTitle>
            <CardDescription>يرجى تعبئة كافة البيانات بدقة لضمان معالجة طلبك بشكل أسرع</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              
              {/* القسم الأول: البيانات الشخصية */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">البيانات الشخصية</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">الاسم الرباعي <span className="text-red-500">*</span></Label>
                    <Input id="fullName" name="fullName" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nationalId">رقم الهوية <span className="text-red-500">*</span></Label>
                    <Input id="nationalId" name="nationalId" dir="ltr" className="text-right" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">رقم الجوال <span className="text-red-500">*</span></Label>
                    <Input id="phone" name="phone" dir="ltr" className="text-right" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">تاريخ الميلاد</Label>
                    <Input id="dateOfBirth" name="dateOfBirth" type="date" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gender">الجنس</Label>
                    <Select name="gender">
                      <SelectTrigger><SelectValue placeholder="اختر الجنس" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ذكر">ذكر</SelectItem>
                        <SelectItem value="أنثى">أنثى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="socialStatus">الحالة الاجتماعية</Label>
                    <Select name="socialStatus">
                      <SelectTrigger><SelectValue placeholder="اختر الحالة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="متزوج">متزوج</SelectItem>
                        <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40 عام</SelectItem>
                        <SelectItem value="مطلق">مطلق</SelectItem>
                        <SelectItem value="أرملة">أرملة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* القسم الثاني: بيانات السكن */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">بيانات السكن والتضرر</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="residencyStatus">حالة النزوح</Label>
                    <Select name="residencyStatus">
                      <SelectTrigger><SelectValue placeholder="اختر الحالة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="نازح">نازح</SelectItem>
                        <SelectItem value="مقيم">مقيم</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="branchId">الشعبة التابع لها <span className="text-red-500">*</span></Label>
                    <Select name="branchId" required>
                      <SelectTrigger><SelectValue placeholder="اختر الشعبة" /></SelectTrigger>
                      <SelectContent>
                        {branches?.data?.map(branch => (
                          <SelectItem key={branch.id} value={branch.id.toString()}>{branch.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="originalArea">المنطقة الأصلية</Label>
                    <Select name="originalArea">
                      <SelectTrigger><SelectValue placeholder="اختر المنطقة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="غرب غزة">غرب غزة</SelectItem>
                        <SelectItem value="شمال غزة">شمال غزة</SelectItem>
                        <SelectItem value="شرق غزة">شرق غزة</SelectItem>
                        <SelectItem value="جنوب غزة">جنوب غزة</SelectItem>
                        <SelectItem value="جنوب القطاع">جنوب القطاع</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="currentNeighborhood">الحي الحالي</Label>
                    <Select name="currentNeighborhood">
                      <SelectTrigger><SelectValue placeholder="اختر الحي" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="حي الزهور">حي الزهور</SelectItem>
                        <SelectItem value="حي النصر والفاروق">حي النصر والفاروق</SelectItem>
                        <SelectItem value="حي النور والإيمان">حي النور والإيمان</SelectItem>
                        <SelectItem value="حي أبو بكر">حي أبو بكر</SelectItem>
                        <SelectItem value="حي شهداء الشاطئ">حي شهداء الشاطئ</SelectItem>
                        <SelectItem value="حي أحمد ياسين">حي أحمد ياسين</SelectItem>
                        <SelectItem value="حي الساحل">حي الساحل</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="housingType">نوع السكن</Label>
                    <Select name="housingType">
                      <SelectTrigger><SelectValue placeholder="اختر نوع السكن" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ملك">ملك</SelectItem>
                        <SelectItem value="إيجار">إيجار</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="propertyDamage">حالة تضرر المنزل</Label>
                    <Select name="propertyDamage">
                      <SelectTrigger><SelectValue placeholder="اختر حالة الضرر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ضرر كلي">ضرر كلي</SelectItem>
                        <SelectItem value="ضرر جزئي">ضرر جزئي</SelectItem>
                        <SelectItem value="لا يوجد">لا يوجد</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="originalAddress">العنوان الأصلي مفصلاً</Label>
                  <Input id="originalAddress" name="originalAddress" />
                </div>
              </div>

              {/* القسم الثالث: بيانات الأسرة */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">بيانات الأسرة</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="familyMembersCount">عدد أفراد الأسرة</Label>
                    <Input id="familyMembersCount" name="familyMembersCount" type="number" min="1" defaultValue="1" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="spouseName">اسم الزوج/ة</Label>
                    <Input id="spouseName" name="spouseName" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="spouseNationalId">رقم هوية الزوج/ة</Label>
                    <Input id="spouseNationalId" name="spouseNationalId" dir="ltr" className="text-right" />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">ملاحظات إضافية (اختياري)</Label>
                <Textarea id="notes" name="notes" className="min-h-[100px]" />
              </div>

              <div className="pt-4">
                <Button type="submit" size="lg" className="w-full md:w-auto" disabled={createBeneficiary.isPending}>
                  {createBeneficiary.isPending ? "جاري الإرسال..." : "إرسال طلب التسجيل"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
