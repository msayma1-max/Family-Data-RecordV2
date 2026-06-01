import { useState } from "react";
import { useListComplaints, useUpdateComplaint, getListComplaintsQueryKey, useListBranches } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function AdminComplaints() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [branchFilter, setBranchFilter] = useState<string>("all");

  const queryParams = {
    status: statusFilter !== "all" ? statusFilter : undefined,
    branchId: branchFilter !== "all" ? Number(branchFilter) : undefined,
  };

  const { data: complaints, isLoading } = useListComplaints(queryParams, {
    query: { keepPreviousData: true }
  });
  
  const { data: branches } = useListBranches();
  const updateComplaint = useUpdateComplaint();
  const queryClient = useQueryClient();

  const handleStatusChange = async (id: number, newStatus: 'new' | 'in_progress' | 'closed') => {
    await updateComplaint.mutateAsync({ id, data: { status: newStatus } });
    queryClient.invalidateQueries({ queryKey: getListComplaintsQueryKey() });
  };

  const statusMap: Record<string, string> = {
    new: "جديدة",
    in_progress: "قيد المعالجة",
    closed: "مغلقة"
  };

  const statusColorMap: Record<string, string> = {
    new: "bg-red-100 text-red-800",
    in_progress: "bg-yellow-100 text-yellow-800",
    closed: "bg-green-100 text-green-800"
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">الشكاوى والاستفسارات</h2>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="حالة الشكوى" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="new">جديدة</SelectItem>
            <SelectItem value="in_progress">قيد المعالجة</SelectItem>
            <SelectItem value="closed">مغلقة</SelectItem>
          </SelectContent>
        </Select>

        <Select value={branchFilter} onValueChange={setBranchFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="الشعبة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الشعب</SelectItem>
            {branches?.data?.map(branch => (
              <SelectItem key={branch.id} value={branch.id.toString()}>{branch.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الرقم</TableHead>
              <TableHead>المستفيد</TableHead>
              <TableHead>الموضوع</TableHead>
              <TableHead>التاريخ</TableHead>
              <TableHead>الحالة</TableHead>
              <TableHead>تغيير الحالة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : complaints?.data?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">لا يوجد شكاوى</TableCell>
              </TableRow>
            ) : (
              complaints?.data?.map((complaint) => (
                <TableRow key={complaint.id}>
                  <TableCell className="font-medium">{complaint.id}</TableCell>
                  <TableCell>{complaint.beneficiaryName}</TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="link" className="p-0 h-auto font-medium text-primary">
                          {complaint.title}
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md text-right rtl">
                        <DialogHeader>
                          <DialogTitle>{complaint.title}</DialogTitle>
                          <DialogDescription>
                            مقدمة من: {complaint.beneficiaryName}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                          <p className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-md border">
                            {complaint.body}
                          </p>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                  <TableCell>{new Date(complaint.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusColorMap[complaint.status]}>
                      {statusMap[complaint.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Select 
                      value={complaint.status} 
                      onValueChange={(val: 'new'|'in_progress'|'closed') => handleStatusChange(complaint.id, val)}
                    >
                      <SelectTrigger className="w-[130px] h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">جديدة</SelectItem>
                        <SelectItem value="in_progress">قيد المعالجة</SelectItem>
                        <SelectItem value="closed">مغلقة</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
