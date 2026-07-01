import { useState } from "react";
import { useRoute } from "wouter";
import { 
  useGetBeneficiary, 
  useUpdateBeneficiary, 
  useListChildren, 
  useListSpouses,
  useListPatients, 
  useListInjured, 
  useListAssistances, 
  useListComplaints, 
  useListNotes,
  useCreateNote,
  useCreateAssistance,
  useCreateChild,
  useCreateSpouse,
  useDeleteSpouse,
  useCreatePatient,
  useCreateInjured,
  useCreateComplaint,
  useListAssistanceTypes,
  useListPaymentAccounts,
  getListNotesQueryKey,
  getListAssistancesQueryKey,
  getGetBeneficiaryQueryKey,
  getListChildrenQueryKey,
  getListSpousesQueryKey,
  getListPatientsQueryKey,
  getListInjuredQueryKey,
  getListComplaintsQueryKey,
  getListPaymentAccountsQueryKey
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
import { FileText, User, Users, HeartPulse, Activity, Gift, MessageSquare, Plus, Pencil, Save, X, Wallet, Trash2 } from "lucide-react";

export default function BeneficiaryProfile() {
  const [isAdminMatch, adminParams] = useRoute("/admin/beneficiary/:id");
  const [, branchParams] = useRoute("/branch/beneficiary/:id");
  
  const idStr = adminParams?.id || branchParams?.id;
  const id = idStr ? parseInt(idStr, 10) : 0;
  const isAdmin = !!isAdminMatch;

  const queryClient = useQueryClient();
  
  const { data: beneficiary, isLoading } = useGetBeneficiary(id, { 
    query: { enabled: !!id, queryKey: getGetBeneficiaryQueryKey(id) } 
  });

  const { data: childrenData } = useListChildren({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListChildrenQueryKey({ beneficiaryId: id }) }
  });
  const { data: spousesData } = useListSpouses({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListSpousesQueryKey({ beneficiaryId: id }) }
  });
  const { data: patientsData } = useListPatients({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListPatientsQueryKey({ beneficiaryId: id }) }
  });
  const { data: injuredData } = useListInjured({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListInjuredQueryKey({ beneficiaryId: id }) }
  });
  const { data: assistancesData } = useListAssistances({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListAssistancesQueryKey({ beneficiaryId: id }) }
  });
  const { data: complaintsData } = useListComplaints({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListComplaintsQueryKey({ beneficiaryId: id }) }
  });
  const { data: notesData } = useListNotes({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListNotesQueryKey({ beneficiaryId: id }) }
  });
  const { data: assistanceTypes } = useListAssistanceTypes();
  const { data: paymentAccountsData } = useListPaymentAccounts({ beneficiaryId: id }, {
    query: { enabled: !!id, queryKey: getListPaymentAccountsQueryKey({ beneficiaryId: id }) }
  });

  const beneficiaryComplaints = complaintsData || [];

  const createNote = useCreateNote();
  const createAssistance = useCreateAssistance();
  const createChild = useCreateChild();
  const createSpouse = useCreateSpouse();
  const deleteSpouse = useDeleteSpouse();
  const createPatient = useCreatePatient();
  const createInjured = useCreateInjured();
  const createComplaint = useCreateComplaint();
  const updateBeneficiary = useUpdateBeneficiary();

  const [noteContent, setNoteContent] = useState("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isAssistanceOpen, setIsAssistanceOpen] = useState(false);
  const [isChildOpen, setIsChildOpen] = useState(false);
  const [isSpouseOpen, setIsSpouseOpen] = useState(false);
  const [isPatientOpen, setIsPatientOpen] = useState(false);
  const [isInjuredOpen, setIsInjuredOpen] = useState(false);
  const [isComplaintOpen, setIsComplaintOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [injForm, setInjForm] = useState({ injuryType: "", injuryDetail: "", injuryDetailOther: "" });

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
    (e.target as HTMLFormElement).reset();
  };

  const handleAddSpouse = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createSpouse.mutateAsync({
      data: {
        beneficiaryId: id,
        name: formData.get("name") as string,
        nationalId: (formData.get("nationalId") as string) || undefined,
        dateOfBirth: (formData.get("dateOfBirth") as string) || undefined,
        phone: (formData.get("phone") as string) || undefined
      }
    });
    queryClient.invalidateQueries({ queryKey: getListSpousesQueryKey({ beneficiaryId: id }) });
    setIsSpouseOpen(false);
    (e.target as HTMLFormElement).reset();
  };

  const handleDeleteSpouse = async (spouseId: number) => {
    await deleteSpouse.mutateAsync({ id: spouseId });
    queryClient.invalidateQueries({ queryKey: getListSpousesQueryKey({ beneficiaryId: id }) });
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
    (e.target as HTMLFormElement).reset();
  };

  const handleAddInjured = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await createInjured.mutateAsync({ 
      data: { 
        beneficiaryId: id, 
        name: formData.get("name") as string,
        injuryType: injForm.injuryType,
        injuryDetail: injForm.injuryDetail,
        injuryDetailOther: injForm.injuryDetail === "أخرى" ? injForm.injuryDetailOther : "",
        injuryDate: formData.get("injuryDate") as string
      } 
    });
    queryClient.invalidateQueries({ queryKey: getListInjuredQueryKey({ beneficiaryId: id }) });
    setIsInjuredOpen(false);
    setInjForm({ injuryType: "", injuryDetail: "", injuryDetailOther: "" });
    (e.target as HTMLFormElement).reset();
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
    (e.target as HTMLFormElement).reset();
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: Record<string, unknown> = {};
    formData.forEach((value, key) => {
      if (value !== "") data[key] = value;
    });
    if (data.familyMembersCount) data.familyMembersCount = Number(data.familyMembersCount);
    await updateBeneficiary.mutateAsync({ id, data });
    queryClient.invalidateQueries({ queryKey: getGetBeneficiaryQueryKey(id) });
    setIsEditOpen(false);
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
          <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline"><Pencil className="ml-2 h-4 w-4" /> تعديل البيانات</Button>
            </DialogTrigger>
            <DialogContent className="rtl max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>تعديل بيانات المستفيد</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>الاسم الرباعي</Label>
                    <Input name="fullName" defaultValue={beneficiary.fullName} />
                  </div>
                  <div className="space-y-2">
                    <Label>رقم الجوال</Label>
                    <Input name="phone" defaultValue={beneficiary.phone || ""} dir="ltr" className="text-right" />
                  </div>
                  <div className="space-y-2">
                    <Label>تاريخ الميلاد</Label>
                    <Input name="dateOfBirth" type="date" defaultValue={beneficiary.dateOfBirth || ""} />
                  </div>
                  <div className="space-y-2">
                    <Label>الجنس</Label>
                    <Select name="gender" defaultValue={beneficiary.gender || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر الجنس" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ذكر">ذكر</SelectItem>
                        <SelectItem value="أنثى">أنثى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>الحالة الاجتماعية</Label>
                    <Select name="socialStatus" defaultValue={beneficiary.socialStatus || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="متزوج">متزوج</SelectItem>
                        <SelectItem value="متعدد الزوجات">متعدد الزوجات</SelectItem>
                        <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40</SelectItem>
                        <SelectItem value="مطلق">مطلق</SelectItem>
                        <SelectItem value="أرملة">أرملة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>عدد أفراد الأسرة</Label>
                    <Input name="familyMembersCount" type="number" min={1} defaultValue={beneficiary.familyMembersCount || ""} />
                  </div>
                  <div className="space-y-2">
                    <Label>حالة النزوح</Label>
                    <Select name="residencyStatus" defaultValue={beneficiary.residencyStatus || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="نازح">نازح</SelectItem>
                        <SelectItem value="مقيم">مقيم</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>المنطقة الأصلية</Label>
                    <Select name="originalArea" defaultValue={beneficiary.originalArea || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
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
                    <Label>نوع السكن</Label>
                    <Select name="housingType" defaultValue={beneficiary.housingType || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ملك">ملك</SelectItem>
                        <SelectItem value="إيجار">إيجار</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>حالة تضرر المنزل</Label>
                    <Select name="propertyDamage" defaultValue={beneficiary.propertyDamage || ""}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ضرر كلي">ضرر كلي</SelectItem>
                        <SelectItem value="ضرر جزئي">ضرر جزئي</SelectItem>
                        <SelectItem value="لا يوجد">لا يوجد</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {isAdmin && (
                    <div className="space-y-2">
                      <Label>حالة الملف</Label>
                      <Select name="status" defaultValue={beneficiary.status}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">قيد المراجعة</SelectItem>
                          <SelectItem value="approved">مقبول</SelectItem>
                          <SelectItem value="active">نشط</SelectItem>
                          <SelectItem value="rejected">مرفوض</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="col-span-2 space-y-2">
                    <Label>العنوان الأصلي</Label>
                    <Input name="originalAddress" defaultValue={beneficiary.originalAddress || ""} />
                  </div>
                </div>
                <div className="border-t pt-4 space-y-2">
                  <Label>ملاحظات</Label>
                  <Textarea name="notes" defaultValue={beneficiary.notes || ""} />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={updateBeneficiary.isPending}>
                    <Save className="ml-2 h-4 w-4" /> حفظ التعديلات
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                    <X className="ml-2 h-4 w-4" /> إلغاء
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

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
                      {(assistanceTypes || []).map(t => (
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
          <TabsTrigger value="accounts"><Wallet className="ml-2 h-4 w-4"/>حسابات الاستلام</TabsTrigger>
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
                {beneficiary.shelterName && (
                  <div>
                    <p className="text-sm text-gray-500">مركز الإيواء / المخيم</p>
                    <p className="font-medium">{beneficiary.shelterName}</p>
                  </div>
                )}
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
                {beneficiary.notes && (
                  <div className="col-span-3">
                    <p className="text-sm text-gray-500">ملاحظات</p>
                    <p className="font-medium whitespace-pre-wrap">{beneficiary.notes}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="family" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>بيانات الأسرة</CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <p className="text-sm text-gray-500">عدد أفراد الأسرة</p>
                <p className="font-medium">{beneficiary.familyMembersCount || '-'}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>الزوجات</CardTitle>
                <CardDescription>قائمة الزوجات ({(spousesData || []).length} من 4)</CardDescription>
              </div>
              <Dialog open={isSpouseOpen} onOpenChange={setIsSpouseOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" disabled={(spousesData || []).length >= 4}>
                    <Plus className="h-4 w-4 ml-2" /> إضافة زوجة
                  </Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>إضافة زوجة جديدة</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddSpouse} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>الاسم الرباعي</Label><Input name="name" required /></div>
                    <div className="space-y-2"><Label>رقم الهوية</Label><Input name="nationalId" dir="ltr" className="text-right" /></div>
                    <div className="space-y-2"><Label>تاريخ الميلاد</Label><Input name="dateOfBirth" type="date" /></div>
                    <div className="space-y-2"><Label>رقم الجوال</Label><Input name="phone" dir="ltr" className="text-right" placeholder="05xxxxxxxx" /></div>
                    <Button type="submit" className="w-full" disabled={createSpouse.isPending}>إضافة</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {(spousesData || []).length === 0 ? (
                (beneficiary.spouseName || beneficiary.spouseNationalId || beneficiary.spouseDateOfBirth || beneficiary.spousePhone) ? (
                  <div className="border rounded-lg p-4">
                    <p className="text-xs text-gray-400 mb-2">سجل قديم</p>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                      <div>
                        <p className="text-sm text-gray-500">الاسم</p>
                        <p className="font-medium">{beneficiary.spouseName || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">رقم الهوية</p>
                        <p className="font-medium" dir="ltr">{beneficiary.spouseNationalId || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">تاريخ الميلاد</p>
                        <p className="font-medium">{beneficiary.spouseDateOfBirth || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">رقم الجوال</p>
                        <p className="font-medium" dir="ltr">{beneficiary.spousePhone || '-'}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 text-center py-4">لا توجد زوجات مسجلات</p>
                )
              ) : (
                <div className="space-y-3">
                  {(spousesData || []).map((spouse) => (
                    <div key={spouse.id} className="border rounded-lg p-4 flex justify-between items-start">
                      <div className="grid grid-cols-2 gap-x-8 gap-y-2 flex-1">
                        <div>
                          <p className="text-sm text-gray-500">الاسم</p>
                          <p className="font-medium">{spouse.name || '-'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">رقم الهوية</p>
                          <p className="font-medium" dir="ltr">{spouse.nationalId || '-'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">تاريخ الميلاد</p>
                          <p className="font-medium">{spouse.dateOfBirth || '-'}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">رقم الجوال</p>
                          <p className="font-medium" dir="ltr">{spouse.phone || '-'}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="text-gray-400 hover:text-red-500 transition-colors mr-2"
                        onClick={() => handleDeleteSpouse(spouse.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="children" className="mt-6">
          <Card>
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle>الأطفال</CardTitle>
                <CardDescription>قائمة بالأطفال دون سن 15 عاماً ({(childrenData || []).length})</CardDescription>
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
                  {(childrenData || []).map(child => (
                    <TableRow key={child.id}>
                      <TableCell>{child.name}</TableCell>
                      <TableCell dir="ltr" className="text-right">{child.nationalId || '-'}</TableCell>
                      <TableCell>{child.dateOfBirth || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!childrenData || childrenData.length === 0) && (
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
                <CardDescription>{(patientsData || []).length} مريض مسجل</CardDescription>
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
                  {(patientsData || []).map(patient => (
                    <TableRow key={patient.id}>
                      <TableCell>{patient.name}</TableCell>
                      <TableCell>{patient.condition || '-'}</TableCell>
                      <TableCell>{patient.needs || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!patientsData || patientsData.length === 0) && (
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
                <CardDescription>{(injuredData || []).length} جريح مسجل</CardDescription>
              </div>
              <Dialog open={isInjuredOpen} onOpenChange={setIsInjuredOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm"><Plus className="h-4 w-4 ml-2" /> إضافة جريح</Button>
                </DialogTrigger>
                <DialogContent className="rtl">
                  <DialogHeader><DialogTitle>إضافة جريح جديد</DialogTitle></DialogHeader>
                  <form onSubmit={handleAddInjured} className="space-y-4 pt-4">
                    <div className="space-y-2"><Label>الاسم</Label><Input name="name" required /></div>
                    <div className="space-y-2">
                      <Label>نوع الإصابة</Label>
                      <Select value={injForm.injuryType} onValueChange={v => setInjForm(f => ({ ...f, injuryType: v }))}>
                        <SelectTrigger><SelectValue placeholder="اختر نوع الإصابة" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="طفيفة">طفيفة</SelectItem>
                          <SelectItem value="متوسطة">متوسطة</SelectItem>
                          <SelectItem value="خطيرة">خطيرة</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>تفصيل الإصابة</Label>
                      <Select value={injForm.injuryDetail} onValueChange={v => setInjForm(f => ({ ...f, injuryDetail: v }))}>
                        <SelectTrigger><SelectValue placeholder="اختر تفصيل الإصابة" /></SelectTrigger>
                        <SelectContent>
                          {["بتر", "شلل", "فقد أطراف", "فقد العين", "كلاهما", "أخرى"].map(d => (
                            <SelectItem key={d} value={d}>{d}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {injForm.injuryDetail === "أخرى" && (
                      <div className="space-y-2">
                        <Label>تفصيل الإصابة (أخرى)</Label>
                        <Input value={injForm.injuryDetailOther} onChange={e => setInjForm(f => ({ ...f, injuryDetailOther: e.target.value }))} placeholder="يرجى كتابة تفصيل الإصابة" />
                      </div>
                    )}
                    <div className="space-y-2"><Label>تاريخ الإصابة</Label><Input name="injuryDate" type="date" /></div>
                    <Button type="submit" disabled={createInjured.isPending}>حفظ</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow><TableHead>الاسم</TableHead><TableHead>نوع الإصابة</TableHead><TableHead>تفصيل الإصابة</TableHead><TableHead>تاريخ الإصابة</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {(injuredData || []).map(inj => (
                    <TableRow key={inj.id}>
                      <TableCell>{inj.name}</TableCell>
                      <TableCell>{inj.injuryType || '-'}</TableCell>
                      <TableCell>{inj.injuryDetail === "أخرى" ? (inj.injuryDetailOther || "أخرى") : (inj.injuryDetail || '-')}</TableCell>
                      <TableCell>{inj.injuryDate || '-'}</TableCell>
                    </TableRow>
                  ))}
                  {(!injuredData || injuredData.length === 0) && (
                    <TableRow><TableCell colSpan={4} className="text-center py-4">لا يوجد جرحى مسجلين</TableCell></TableRow>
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
                  {(assistancesData || []).map((ast) => (
                    <TableRow key={ast.id}>
                      <TableCell>{ast.typeName}</TableCell>
                      <TableCell>{ast.value || '-'}</TableCell>
                      <TableCell>{new Date(ast.date).toLocaleDateString('ar-EG')}</TableCell>
                    </TableRow>
                  ))}
                  {(!assistancesData || assistancesData.length === 0) && (
                    <TableRow><TableCell colSpan={3} className="text-center py-4">لا يوجد استفادات مسجلة</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="accounts" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>حسابات استلام المساعدات</CardTitle>
              <CardDescription>الحسابات البنكية والمحافظ الإلكترونية التي أضافها المستفيد</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>نوع الحساب</TableHead>
                    <TableHead>طريقة الإدخال</TableHead>
                    <TableHead>البيانات</TableHead>
                    <TableHead>تاريخ الإضافة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(paymentAccountsData || []).map((acc) => {
                    const typeLabel: Record<string, string> = { bank: "بنك", paypal: "محفظة باي بال", jawwal_pay: "محفظة جوال بي" };
                    const idLabel: Record<string, string> = { mobile: "رقم الجوال", iban: "رقم الآيبان" };
                    return (
                      <TableRow key={acc.id}>
                        <TableCell>{typeLabel[acc.accountType] || acc.accountType}</TableCell>
                        <TableCell>{acc.bankIdentifierType ? (idLabel[acc.bankIdentifierType] || acc.bankIdentifierType) : '-'}</TableCell>
                        <TableCell dir="ltr" className="text-right">{acc.accountValue}</TableCell>
                        <TableCell>{new Date(acc.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                      </TableRow>
                    );
                  })}
                  {(!paymentAccountsData || paymentAccountsData.length === 0) && (
                    <TableRow><TableCell colSpan={4} className="text-center py-4">لا يوجد حسابات مسجلة</TableCell></TableRow>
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
                <CardDescription>{beneficiaryComplaints.length} شكوى</CardDescription>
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
                      <TableCell><Badge variant="outline">{complaintStatusMap[comp.status] || comp.status}</Badge></TableCell>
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
              <h3 className="text-lg font-medium">ملاحظات الإدارة والحي</h3>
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
              {(notesData || []).map(note => (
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
              {(!notesData || notesData.length === 0) && (
                <Card><CardContent className="py-8 text-center text-gray-500">لا يوجد ملاحظات</CardContent></Card>
              )}
            </div>
          </div>
        </TabsContent>
        
      </Tabs>
    </div>
  );
}
