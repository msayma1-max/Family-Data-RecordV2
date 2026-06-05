import { useState } from "react";
import { useListUsers, useCreateUser, useListBranches, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AdminUsers() {
  const { data: users, isLoading } = useListUsers();
  const { data: branches } = useListBranches();
  const createUser = useCreateUser();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const role = formData.get("role") as 'admin' | 'branch_manager' | 'beneficiary';
    const branchIdStr = formData.get("branchId") as string;
    
    const data = {
      username: formData.get("username") as string,
      password: formData.get("password") as string,
      name: formData.get("name") as string,
      role: role,
      branchId: branchIdStr ? Number(branchIdStr) : null,
    };
    
    await createUser.mutateAsync({ data });
    queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
    setIsOpen(false);
  };

  const roleMap: Record<string, string> = {
    admin: "مدير نظام",
    branch_manager: "مدير شعبة",
    beneficiary: "مستفيد"
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">إدارة المستخدمين</h2>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="ml-2 h-4 w-4" />
              إضافة مستخدم
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md text-right rtl">
            <DialogHeader>
              <DialogTitle>إضافة مستخدم جديد</DialogTitle>
              <DialogDescription>
                قم بإدخال بيانات المستخدم الجديد.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="name">الاسم</Label>
                <Input id="name" name="name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">اسم المستخدم <span className="text-red-500">*</span></Label>
                <Input id="username" name="username" dir="ltr" className="text-right" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">كلمة المرور <span className="text-red-500">*</span></Label>
                <Input id="password" name="password" type="password" dir="ltr" className="text-right" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">الدور <span className="text-red-500">*</span></Label>
                <Select name="role" defaultValue="branch_manager" required>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">مدير نظام</SelectItem>
                    <SelectItem value="branch_manager">مدير شعبة</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="branchId">الشعبة (لمدراء الشعب)</Label>
                <Select name="branchId">
                  <SelectTrigger><SelectValue placeholder="اختر الشعبة" /></SelectTrigger>
                  <SelectContent>
                    {(branches || []).map(branch => (
                      <SelectItem key={branch.id} value={branch.id.toString()}>{branch.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={createUser.isPending}>
                {createUser.isPending ? "جاري الإضافة..." : "حفظ"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-md bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>الاسم</TableHead>
              <TableHead>اسم المستخدم</TableHead>
              <TableHead>الدور</TableHead>
              <TableHead>الشعبة</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">جاري التحميل...</TableCell>
              </TableRow>
            ) : (users || []).length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">لا يوجد بيانات لعرضها</TableCell>
              </TableRow>
            ) : (
              (users || []).map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name || "-"}</TableCell>
                  <TableCell dir="ltr" className="text-right">{user.username}</TableCell>
                  <TableCell>
                    <Badge variant={user.role === 'admin' ? 'default' : 'outline'}>
                      {roleMap[user.role] || user.role}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.branchName || "-"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
