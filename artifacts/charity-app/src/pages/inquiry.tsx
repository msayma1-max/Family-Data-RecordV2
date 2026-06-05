import { useState } from "react";
import { useLookupBeneficiary, getLookupBeneficiaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Search, ArrowRight } from "lucide-react";
import { Link } from "wouter";

export default function Inquiry() {
  const [nationalId, setNationalId] = useState("");
  const [searchedId, setSearchedId] = useState("");
  const queryClient = useQueryClient();

  const { data: beneficiary, isLoading, isError } = useLookupBeneficiary(
    { nationalId: searchedId },
    { query: { enabled: searchedId.length > 0, queryKey: getLookupBeneficiaryQueryKey({ nationalId: searchedId }) } }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (nationalId.trim()) {
      setSearchedId(nationalId);
    }
  };

  const statusMap: Record<string, string> = {
    pending: "قيد المراجعة",
    approved: "مقبول",
    rejected: "مرفوض",
    active: "نشط"
  };

  const statusColorMap: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    active: "bg-blue-100 text-blue-800"
  };

  return (
    <div className="min-h-screen bg-gray-50 rtl p-4 md:p-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div>
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowRight className="ml-2 h-4 w-4" />
              العودة للرئيسية
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">الاستعلام عن ملف مستفيد</h1>
          <p className="text-gray-500 mt-2">أدخل رقم الهوية لمعرفة حالة ملفك والمساعدات المستلمة</p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex gap-4 items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor="nationalId">رقم الهوية</Label>
                <Input
                  id="nationalId"
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder="أدخل رقم الهوية المكون من 9 أرقام"
                  dir="ltr"
                  className="text-right"
                />
              </div>
              <Button type="submit" disabled={isLoading}>
                <Search className="ml-2 h-4 w-4" />
                بحث
              </Button>
            </form>
          </CardContent>
        </Card>

        {isLoading && (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-gray-500">جاري البحث...</p>
          </div>
        )}

        {isError && !isLoading && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-6 text-center text-red-600">
              لم يتم العثور على ملف بهذا الرقم. يرجى التأكد من رقم الهوية أو تسجيل ملف جديد.
            </CardContent>
          </Card>
        )}

        {beneficiary && !isLoading && (
          <Card>
            <CardHeader>
              <CardTitle>نتيجة الاستعلام</CardTitle>
              <CardDescription>تم العثور على الملف بنجاح</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500 mb-1">الاسم الرباعي</p>
                  <p className="font-semibold">{beneficiary.fullName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">رقم الملف</p>
                  <p className="font-semibold text-primary">{beneficiary.fileNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">الشعبة التابع لها</p>
                  <p className="font-semibold">{beneficiary.branchName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">حالة الملف</p>
                  <Badge variant="outline" className={statusColorMap[beneficiary.status] || ""}>
                    {statusMap[beneficiary.status] || beneficiary.status}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">عدد المساعدات المستلمة</p>
                  <p className="font-semibold">{beneficiary.assistanceCount}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">تاريخ آخر مساعدة</p>
                  <p className="font-semibold">
                    {beneficiary.lastAssistanceDate 
                      ? new Date(beneficiary.lastAssistanceDate).toLocaleDateString('ar-EG')
                      : "لا يوجد"
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
