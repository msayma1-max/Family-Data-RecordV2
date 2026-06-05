import { useState } from "react";
import { useListAssistanceTypes, useCreateAssistanceType, useDeleteAssistanceType, getListAssistanceTypesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";

export default function AdminAssistanceTypes() {
  const { data: assistanceTypes, isLoading } = useListAssistanceTypes();
  const createAssistanceType = useCreateAssistanceType();
  const deleteAssistanceType = useDeleteAssistanceType();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
    };
    
    await createAssistanceType.mutateAsync({ data });
    queryClient.invalidateQueries({ queryKey: getListAssistanceTypesQueryKey() });
    setIsOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (window.confirm("هل أنت متأكد من حذف هذا النوع؟")) {
      await deleteAssistanceType.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListAssistanceTypesQueryKey() });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">أنواع المساعدات</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="ml-2 h-4 w-4" />
              إضافة نوع
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md text-right rtl">
            <DialogHeader>
              <DialogTitle>إضافة نوع مساعدة جديد</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">اسم النوع <span className="text-red-500">*</span></Label>
                <Input id="name" name="name" required />
              </div>
              <Button type="submit" className="w-full" disabled={createAssistanceType.isPending}>
                {createAssistanceType.isPending ? "جاري الإضافة..." : "حفظ"}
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
              <TableHead>اسم النوع</TableHead>
              <TableHead>تاريخ الإضافة</TableHead>
              <TableHead>إجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : (assistanceTypes || []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">لا يوجد بيانات</TableCell>
              </TableRow>
            ) : (
              (assistanceTypes || []).map((type) => (
                <TableRow key={type.id}>
                  <TableCell className="font-medium">{type.id}</TableCell>
                  <TableCell>{type.name}</TableCell>
                  <TableCell>{new Date(type.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(type.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
