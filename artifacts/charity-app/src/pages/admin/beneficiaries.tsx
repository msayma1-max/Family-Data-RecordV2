import { useState } from "react";
import { useListBeneficiaries, useUpdateBeneficiary, useDeleteBeneficiary, getListBeneficiariesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Eye, Trash2, ChevronRight, ChevronLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BRANCHES = [
  { id: 1, name: "حي الزهور" },
  { id: 2, name: "حي النصر والفاروق" },
  { id: 3, name: "حي النور والإيمان" },
  { id: 4, name: "حي أبو بكر" },
  { id: 5, name: "حي شهداء الشاطئ" },
  { id: 6, name: "حي أحمد ياسين" },
  { id: 7, name: "حي الساحل" },
];

const STATUS_MAP: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  active: "نشط",
};

const STATUS_COLOR: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  active: "bg-blue-100 text-blue-800",
};

export default function AdminBeneficiaries() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [socialStatusFilter, setSocialStatusFilter] = useState("all");
  const [residenceFilter, setResidenceFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const LIMIT = 100;

  const queryParams = {
    search: search || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    socialStatus: socialStatusFilter !== "all" ? socialStatusFilter : undefined,
    residenceType: residenceFilter !== "all" ? residenceFilter : undefined,
    branchId: branchFilter ?? undefined,
    page,
    limit: LIMIT,
  };

  const { data, isLoading } = useListBeneficiaries(queryParams);

  const queryClient = useQueryClient();
  const updateMutation = useUpdateBeneficiary();
  const deleteMutation = useDeleteBeneficiary();

  const totalPages = data ? Math.ceil(data.total / LIMIT) : 1;

  const handleStatusChange = async (id: number, newStatus: string) => {
    await updateMutation.mutateAsync({ id, data: { status: newStatus } });
    queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف ملف "${name}"؟`)) return;
    await deleteMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
    toast({ title: "تم حذف الملف بنجاح" });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">إدارة المستفيدين</h2>
        <Link href="/register">
          <Button>تسجيل مستفيد جديد</Button>
        </Link>
      </div>

      {/* Branch tabs */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={branchFilter === null ? "default" : "outline"}
          size="sm"
          onClick={() => { setBranchFilter(null); setPage(1); }}
        >
          جميع الأحياء
        </Button>
        {BRANCHES.map(b => (
          <Button
            key={b.id}
            variant={branchFilter === b.id ? "default" : "outline"}
            size="sm"
            onClick={() => { setBranchFilter(b.id); setPage(1); }}
          >
            {b.name}
          </Button>
        ))}
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="بحث بالاسم أو الهوية أو الجوال أو رقم الملف..."
            className="pr-9"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="حالة الملف" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="pending">قيد المراجعة</SelectItem>
            <SelectItem value="approved">مقبول</SelectItem>
            <SelectItem value="active">نشط</SelectItem>
            <SelectItem value="rejected">مرفوض</SelectItem>
          </SelectContent>
        </Select>
        <Select value={socialStatusFilter} onValueChange={(v) => { setSocialStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="الحالة الاجتماعية" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="متزوج">متزوج</SelectItem>
            <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40</SelectItem>
            <SelectItem value="مطلق">مطلق</SelectItem>
            <SelectItem value="أرملة">أرملة</SelectItem>
          </SelectContent>
        </Select>
        <Select value={residenceFilter} onValueChange={(v) => { setResidenceFilter(v); setPage(1); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="نوع الإقامة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كلاهما</SelectItem>
            <SelectItem value="neighborhood">الأحياء</SelectItem>
            <SelectItem value="shelter">مراكز الإيواء</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Stats bar */}
      <div className="text-sm text-gray-500">
        إجمالي النتائج: <span className="font-semibold text-gray-900">{data?.total ?? 0}</span> مستفيد
        {data && totalPages > 1 && (
          <span className="mr-3">— صفحة {page} من {totalPages}</span>
        )}
      </div>

      <div className="border rounded-md bg-white overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>رقم الملف</TableHead>
              <TableHead>الاسم الرباعي</TableHead>
              <TableHead>رقم الهوية</TableHead>
              <TableHead>رقم الجوال</TableHead>
              <TableHead>الحي</TableHead>
              <TableHead>الحالة الاجتماعية</TableHead>
              <TableHead>أفراد الأسرة</TableHead>
              <TableHead>حالة الملف</TableHead>
              <TableHead>الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : !data?.data?.length ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-8 text-gray-400">لا يوجد بيانات لعرضها</TableCell>
              </TableRow>
            ) : (
              data.data.map((b) => (
                <TableRow key={b.id} className="hover:bg-gray-50">
                  <TableCell className="font-mono text-sm">{b.fileNumber}</TableCell>
                  <TableCell className="font-medium">{b.fullName}</TableCell>
                  <TableCell dir="ltr" className="text-right text-sm">{b.nationalId}</TableCell>
                  <TableCell dir="ltr" className="text-right text-sm">{b.phone}</TableCell>
                  <TableCell className="text-sm">{b.branchName}</TableCell>
                  <TableCell className="text-sm">{b.socialStatus || '-'}</TableCell>
                  <TableCell className="text-center">{b.familyMembersCount ?? '-'}</TableCell>
                  <TableCell>
                    <Select
                      value={b.status}
                      onValueChange={(val) => handleStatusChange(b.id, val)}
                    >
                      <SelectTrigger className={`w-[130px] h-7 text-xs ${STATUS_COLOR[b.status]}`}>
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
                    <div className="flex gap-1">
                      <Link href={`/admin/beneficiary/${b.id}`}>
                        <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
                          <Eye className="h-3 w-3 ml-1" /> عرض
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => handleDelete(b.id, b.fullName)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            <ChevronRight className="h-4 w-4" />
            السابق
          </Button>
          <div className="flex items-center gap-1 text-sm">
            صفحة
            <Input
              type="number"
              min={1}
              max={totalPages}
              value={page}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= totalPages) setPage(v);
              }}
              className="w-16 h-8 text-center"
            />
            من {totalPages}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            التالي
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
