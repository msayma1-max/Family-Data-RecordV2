import { useState } from "react";
import { useListBranches, useCreateBranch, getListBranchesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";

export default function AdminBranches() {
  const { data: branches, isLoading } = useListBranches();
  const createBranch = useCreateBranch();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      description: formData.get("description") as string,
    };
    
    await createBranch.mutateAsync({ data });
    queryClient.invalidateQueries({ queryKey: getListBranchesQueryKey() });
    setIsOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">إدارة الشعب</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="ml-2 h-4 w-4" />
              إضافة شعبة
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md text-right rtl">
            <DialogHeader>
              <DialogTitle>إضافة شعبة جديدة</DialogTitle>
              <DialogDescription>
                قم بإدخال بيانات الشعبة الجديدة.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">اسم الشعبة <span className="text-red-500">*</span></Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">وصف الشعبة</Label>
                <Input id="description" name="description" />
              </div>
              <Button type="submit" className="w-full" disabled={createBranch.isPending}>
                {createBranch.isPending ? "جاري الإضافة..." : "حفظ"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الرقم</TableHead>
              <TableHead>اسم الشعبة</TableHead>
              <TableHead>الوصف</TableHead>
              <TableHead>تاريخ الإنشاء</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : (branches || []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">لا يوجد بيانات لعرضها</TableCell>
              </TableRow>
            ) : (
              (branches || []).map((branch) => (
                <TableRow key={branch.id}>
                  <TableCell className="font-medium">{branch.id}</TableCell>
                  <TableCell>{branch.name}</TableCell>
                  <TableCell>{branch.description || "-"}</TableCell>
                  <TableCell>{new Date(branch.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
