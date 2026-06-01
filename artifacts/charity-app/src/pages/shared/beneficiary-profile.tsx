import { useState } from "react";
import { useRoute } from "wouter";
import { 
  useGetBeneficiary, 
  useUpdateBeneficiary, 
  useListChildren, 
  useListPatients, 
  useListInjured, 
  useListAssistances, 
  useListComplaints, 
  useListNotes,
  useCreateNote,
  useCreateAssistance,
  useCreateChild,
  useCreatePatient,
  useCreateInjured,
  useCreateComplaint,
  useListAssistanceTypes,
  getListNotesQueryKey,
  getListAssistancesQueryKey,
  getGetBeneficiaryQueryKey,
  getListChildrenQueryKey,
  getListPatientsQueryKey,
  getListInjuredQueryKey,
  getListComplaintsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, User, Users, HeartPulse, Activity, Gift, MessageSquare, Plus } from "lucide-react";

export default function BeneficiaryProfile() {
  // Try to match both admin and branch routes
  const [isAdminMatch, adminParams] = useRoute("/admin/beneficiary/:id");
  const [isBranchMatch, branchParams] = useRoute("/branch/beneficiary/:id");
  
  const idStr = adminParams?.id || branchParams?.id;
  const id = idStr ? parseInt(idStr, 10) : 0;

  const queryClient = useQueryClient();
  
  const { data: beneficiary, isLoading } = useGetBeneficiary(id, { 
    query: { enabled: !!id, queryKey: getGetBeneficiaryQueryKey(id) } 
  });

  const { data: childrenData } = useListChildren({ beneficiaryId: id }, { query: { enabled: !!id } });
  const { data: patientsData } = useListPatients({ beneficiaryId: id }, { query: { enabled: !!id } });
  const { data: injuredData } = useListInjured({ beneficiaryId: id }, { query: { enabled: !!id } });
  const { data: assistancesData } = useListAssistances({ beneficiaryId: id }, { query: { enabled: !!id } });
  
  // Note: ListComplaintsParams uses branchId, status. The requirements state complaint has beneficiaryId.
  // We'll pass nothing to ListComplaints and filter client side if necessary, or just not show it in the generic way.
  // Wait, let's just fetch complaints and show them if we have them. 
  // Actually, listComplaints doesn't take beneficiaryId according to types? Oh, let's check types.
  // ListComplaintsParams: { branchId?: number; status?: string }
  // Since we can't filter by beneficiaryId via API directly based on params, we might just not show a full table or fetch all for branch and filter.
  // For now, let's just fetch all for branch and filter by beneficiaryId.
  const { data: complaintsData } = useListComplaints({ branchId: beneficiary?.branchId }, { query: { enabled: !!beneficiary?.branchId } });
  
  const beneficiaryComplaints = complaintsData?.data?.filter(c => c.beneficiaryId === id) || [];

  const { data: notesData } = useListNotes({ beneficiaryId: id }, { query: { enabled: !!id } });
  const { data: assistanceTypes } = useListAssistanceTypes();

  // Mutations
  const createNote = useCreateNote();
  const createAssistance = useCreateAssistance();
  const createChild = useCreateChild();
  const createPatient = useCreatePatient();
  const createInjured = useCreateInjured();
  const createComplaint = useCreateComplaint();
  const updateBeneficiary = useUpdateBeneficiary();

  const [noteContent, setNoteContent] = useState("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isAssistanceOpen, setIsAssistanceOpen] = useState(false);
  const [isChildOpen, setIsChildOpen] = useState(false);
  const [isPatientOpen, setIsPatientOpen] = useState(false);
  const [isInjuredOpen, setIsInjuredOpen] = useState(false);
  const [isComplaintOpen, setIsComplaintOpen] = useState(false);

  if (isLoading || !beneficiary) {
    return <div className="text-center py-10">جاري التحميل...</div>;
  }

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    await createNote.mutateAsync({ data: { beneficiaryId: id, content: noteContent } });
    queryClient.invalidateQueries({ queryKey: getListNotesQueryKey({ beneficiaryId: id }) });
    setNoteContent("");
    setIsNoteOpen(false);
  };

  const handleAddAssistance = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const typeId = Number(formData.get("typeId"));
    const value = formData.get("value") as string;
    const date = formData.get("date") as string;
    
    await createAssistance.mutateAsync({ 
      data: { beneficiaryId: id, typeId, value, date, donorOrg: "", notes: "" } 
    });
    queryClient.invalidateQueries({ queryKey: getListAssistancesQueryKey({ beneficiaryId: id }) });
    queryClient.invalidateQueries({ queryKey: getGetBeneficiaryQueryKey(id) });
    setIsAssistanceOpen(false);
  };

  const handleAddChild = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createChild.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        name: formData.get("name") as string,
        nationalId: formData.get("nationalId") as string,
        dateOfBirth: formData.get("dateOfBirth") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey({ beneficiaryId: id }) });
    setIsChildOpen(false);
  };

  const handleAddPatient = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createPatient.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        name: formData.get("name") as string,
        condition: formData.get("condition") as string,
        needs: formData.get("needs") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey({ beneficiaryId: id }) });
    setIsPatientOpen(false);
  };

  const handleAddInjured = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createInjured.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        name: formData.get("name") as string,
        injuryType: formData.get("injuryType") as string,
        injuryDate: formData.get("injuryDate") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListInjuredQueryKey({ beneficiaryId: id }) });
    setIsInjuredOpen(false);
  };

  const handleAddComplaint = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createComplaint.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        title: formData.get("title") as string,
        body: formData.get("body") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListComplaintsQueryKey() });
    setIsComplaintOpen(false);
  };

  const statusMap: Record<string, string> = {
    pending: "قيد المراجعة",
    approved: "مقبول",
    rejected: "مرفوض",
    active: "نشط"
  };

  const complaintStatusMap: Record<string, string> = {
    new: "جديدة",
    in_progress: "قيد المعالجة",
    closed: "مغلقة"
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{beneficiary.fullName}</h2>
          <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
            <Badge variant="outline" className="text-primary border-primary">ملف رقم: {beneficiary.fileNumber}</Badge>
            <span>الهوية: <span dir="ltr">{beneficiary.nationalId}</span></span>
            <Badge>{statusMap[beneficiary.status]}</Badge>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={isAssistanceOpen} onOpenChange={setIsAssistanceOpen}>
            <DialogTrigger asChild>
              <Button><Gift className="ml-2 h-4 w-4" /> صرف مساعدة</Button>
            </DialogTrigger>
            <DialogContent className="rtl">
              <DialogHeader>
                <DialogTitle>صرف مساعدة جديدة</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddAssistance} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>نوع المساعدة</Label>
                  <Select name="typeId" required>
                    <SelectTrigger><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                    <SelectContent>
                      {assistanceTypes?.data?.map(t => (
                        <SelectItem key={t.id} value={t.id.toString()}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>القيمة / التفاصيل</Label>
                  <Input name="value" />
                </div>
                <div className="space-y-2">
                  <Label>التاريخ</Label>
                  <Input name="date" type="date" required defaultValue={new Date().toISOString().split('T')[0]} />
                </div>
                <Button type="submit" className="w-full" disabled={createAssistance.isPending}>حفظ</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="personal" className="w-full" dir="rtl">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="personal"><User className="ml-2 h-4 w-4"/>البيانات الشخصية</TabsTrigger>
          <TabsTrigger value="family"><Users className="ml-2 h-4 w-4"/>بيانات الأسرة</TabsTrigger>
          <TabsTrigger value="children"><Users className="ml-2 h-4 w-4"/>الأطفال</TabsTrigger>
          <TabsTrigger value="patients"><HeartPulse className="ml-2 h-4 w-4"/>المرضى</TabsTrigger>
          <TabsTrigger value="injured"><Activity className="ml-2 h-4 w-4"/>الجرحى</TabsTrigger>
          <TabsTrigger value="assistances"><Gift className="ml-2 h-4 w-4"/>الاستفادات</TabsTrigger>
          <TabsTrigger value="complaints"><MessageSquare className="ml-2 h-4 w-4"/>الشكاوى</TabsTrigger>
          <TabsTrigger value="notes"><FileText className="ml-2 h-4 w-4"/>الملاحظات</TabsTrigger>
        </TabsList>
        
        <TabsContent value="personal" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>البيانات الشخصية</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-sm text-gray-500">الجوال</p>
                  <p className="font-medium" dir="ltr">{beneficiary.phone}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">تاريخ الميلاد</p>
                  <p className="font-medium">{beneficiary.dateOfBirth || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الجنس</p>
                  <p className="font-medium">{beneficiary.gender || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الحالة الاجتماعية</p>
                  <p className="font-medium">{beneficiary.socialStatus || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">حالة النزوح</p>
                  <p className="font-medium">{beneficiary.residencyStatus || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">المنطقة الأصلية</p>
                  <p className="font-medium">{beneficiary.originalArea || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الحي الحالي</p>
                  <p className="font-medium">{beneficiary.currentNeighborhood || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">نوع السكن</p>
                  <p className="font-medium">{beneficiary.housingType || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">حالة تضرر المنزل</p>
                  <p className="font-medium">{beneficiary.propertyDamage || '-'}</p>
                </div>
                <div className="col-span-3">
                  <p className="text-sm text-gray-500">العنوان الأصلي</p>
                  <p className="font-medium">{beneficiary.originalAddress || '-'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="family" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>بيانات الأسرة</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-sm text-gray-500">عدد أفراد الأسرة</p>
                  <p className="font-medium">{beneficiary.familyMembersCount || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">اسم الزوج/ة</p>
                  <p className="font-medium">{beneficiary.spouseName || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">رقم هوية الزوج/ة</p>
                  <p className="font-medium" dir="ltr">{beneficiary.spouseNationalId || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">تاريخ ميلاد الزوج/ة</p>
                  <p className="font-medium">{beneficiary.spouseDateOfBirth || '-'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="children" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>الأطفال</CardTitle>
                <CardDescription>قائمة بالأطفال دون سن 15 عاماً</CardDescription>
              </div>
              <Dialog open={isChildOpen} onOpenChange={setIsChildOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة طفل</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>إضافة طفل جديد</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddChild} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>الاسم</Label><Input name="name" required /></div>
                    <div className="space-y-2"><Label>رقم الهوية</Label><Input name="nationalId" dir="ltr" /></div>
                    <div className="space-y-2"><Label>تاريخ الميلاد</Label><Input name="dateOfBirth" type="date" /></div>
                    <Button type="submit" disabled={createChild.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>الاسم</TableHead><TableHead>رقم الهوية</TableHead><TableHead>تاريخ الميلاد</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {childrenData?.data?.map(child => (
                    <TableRow key={child.id}>
                      <TableCell>{child.name}</TableCell>
                      <TableCell dir="ltr" className="text-right">{child.nationalId || '-'}</TableCell>
                      <TableCell>{child.dateOfBirth || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!childrenData?.data || childrenData.data.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد أطفال مسجلين</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patients" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>المرضى</CardTitle>
              </div>
              <Dialog open={isPatientOpen} onOpenChange={setIsPatientOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة مريض</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>إضافة مريض جديد</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddPatient} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>الاسم</Label><Input name="name" required /></div>
                    <div className="space-y-2"><Label>الحالة المرضية</Label><Input name="condition" /></div>
                    <div className="space-y-2"><Label>الاحتياجات</Label><Input name="needs" /></div>
                    <Button type="submit" disabled={createPatient.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>الاسم</TableHead><TableHead>الحالة المرضية</TableHead><TableHead>الاحتياجات</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {patientsData?.data?.map(patient => (
                    <TableRow key={patient.id}>
                      <TableCell>{patient.name}</TableCell>
                      <TableCell>{patient.condition || '-'}</TableCell>
                      <TableCell>{patient.needs || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!patientsData?.data || patientsData.data.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد مرضى مسجلين</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="injured" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>الجرحى</CardTitle>
              </div>
              <Dialog open={isInjuredOpen} onOpenChange={setIsInjuredOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة جريح</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>إضافة جريح جديد</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddInjured} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>الاسم</Label><Input name="name" required /></div>
                    <div className="space-y-2"><Label>نوع الإصابة</Label><Input name="injuryType" /></div>
                    <div className="space-y-2"><Label>تاريخ الإصابة</Label><Input name="injuryDate" type="date" /></div>
                    <Button type="submit" disabled={createInjured.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>الاسم</TableHead><TableHead>نوع الإصابة</TableHead><TableHead>تاريخ الإصابة</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {injuredData?.data?.map(inj => (
                    <TableRow key={inj.id}>
                      <TableCell>{inj.name}</TableCell>
                      <TableCell>{inj.injuryType || '-'}</TableCell>
                      <TableCell>{inj.injuryDate || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!injuredData?.data || injuredData.data.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد جرحى مسجلين</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assistances" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>سجل الاستفادات</CardTitle>
              <CardDescription>إجمالي المساعدات: {beneficiary.assistanceCount}</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>نوع المساعدة</TableHead>
                    <TableHead>القيمة</TableHead>
                    <TableHead>التاريخ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assistancesData?.data?.map((ast) => (
                    <TableRow key={ast.id}>
                      <TableCell>{ast.typeName}</TableCell>
                      <TableCell>{ast.value}</TableCell>
                      <TableCell>{new Date(ast.date).toLocaleDateString('ar-EG')}</TableCell>
                    </TableRow>
                  ))}
                  {(!assistancesData?.data || assistancesData.data.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد استفادات مسجلة</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="complaints" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>الشكاوى</CardTitle>
              </div>
              <Dialog open={isComplaintOpen} onOpenChange={setIsComplaintOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> تقديم شكوى</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>تقديم شكوى أو استفسار</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddComplaint} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>العنوان</Label><Input name="title" required /></div>
                    <div className="space-y-2"><Label>التفاصيل</Label><Textarea name="body" required /></div>
                    <Button type="submit" disabled={createComplaint.isPending}>إرسال الشكوى</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>العنوان</TableHead><TableHead>التاريخ</TableHead><TableHead>الحالة</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {beneficiaryComplaints.map(comp => (
                    <TableRow key={comp.id}>
                      <TableCell className="font-medium">{comp.title}</TableCell>
                      <TableCell>{new Date(comp.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                      <TableCell><Badge variant="outline">{complaintStatusMap[comp.status]}</Badge></TableCell>
                    </TableRow>
                  ))}
                  {beneficiaryComplaints.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد شكاوى</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="mt-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">ملاحظات الإدارة والشعبة</h3>
              <Dialog open={isNoteOpen} onOpenChange={setIsNoteOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة ملاحظة</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>ملاحظة جديدة</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddNote} className="space-y-4 pt-4">
                    <Textarea 
                      value={noteContent} 
                      onChange={e => setNoteContent(e.target.value)} 
                      placeholder="اكتب ملاحظتك هنا..."
                      required
                    />
                    <Button type="submit" disabled={createNote.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <div className="space-y-4">
              {notesData?.data?.map(note => (
                <Card key={note.id}>
                  <CardContent className="pt-6">
                    <p className="whitespace-pre-wrap">{note.content}</p>
                    <div className="mt-4 flex justify-between text-xs text-gray-400">
                      <span>بواسطة: {note.authorName}</span>
                      <span>{new Date(note.createdAt).toLocaleString('ar-EG')}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {(!notesData?.data || notesData.data.length === 0) && (
                <Card><CardContent className="py-8 text-center text-gray-500">لا يوجد ملاحظات</CardContent></Card>
              )}
            </div>
          </div>
        </TabsContent>
        
      </Tabs>
    </div>
  );
}
