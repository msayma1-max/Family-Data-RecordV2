import { useState } from "react";
import { useListBeneficiaries, useUpdateBeneficiary, getListBeneficiariesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Eye, Edit } from "lucide-react";

export default function AdminBeneficiaries() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  
  const queryParams = {
    search: search || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    page,
    limit: 20
  };

  const { data, isLoading } = useListBeneficiaries(queryParams, {
    query: { keepPreviousData: true }
  });
  
  const queryClient = useQueryClient();
  const updateStatusMutation = useUpdateBeneficiary();

  const handleStatusChange = async (id: number, newStatus: string) => {
    await updateStatusMutation.mutateAsync({ id, data: { status: newStatus } });
    queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">إدارة المستفيدين</h2>
        <Link href="/register">
          <Button>تسجيل مستفيد جديد</Button>
        </Link>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو رقم الهوية أو رقم الملف..."
            className="pr-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="حالة الملف" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="pending">قيد المراجعة</SelectItem>
            <SelectItem value="approved">مقبول</SelectItem>
            <SelectItem value="active">نشط</SelectItem>
            <SelectItem value="rejected">مرفوض</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>رقم الملف</TableHead>
              <TableHead>الاسم الرباعي</TableHead>
              <TableHead>رقم الهوية</TableHead>
              <TableHead>الشعبة</TableHead>
              <TableHead>الحالة</TableHead>
              <TableHead>الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : data?.data?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">لا يوجد بيانات لعرضها</TableCell>
              </TableRow>
            ) : (
              data?.data?.map((beneficiary) => (
                <TableRow key={beneficiary.id}>
                  <TableCell className="font-medium">{beneficiary.fileNumber}</TableCell>
                  <TableCell>{beneficiary.fullName}</TableCell>
                  <TableCell dir="ltr" className="text-right">{beneficiary.nationalId}</TableCell>
                  <TableCell>{beneficiary.branchName}</TableCell>
                  <TableCell>
                    <Select 
                      value={beneficiary.status} 
                      onValueChange={(val) => handleStatusChange(beneficiary.id, val)}
                    >
                      <SelectTrigger className={`w-[130px] h-8 text-xs ${statusColorMap[beneficiary.status]}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">قيد المراجعة</SelectItem>
                        <SelectItem value="approved">مقبول</SelectItem>
                        <SelectItem value="active">نشط</SelectItem>
                        <SelectItem value="rejected">مرفوض</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Link href={`/admin/beneficiary/${beneficiary.id}`}>
                        <Button variant="outline" size="sm" className="h-8 px-2">
                          <Eye className="h-4 w-4 ml-1" /> عرض
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Pagination controls could go here */}
    </div>
  );
}
