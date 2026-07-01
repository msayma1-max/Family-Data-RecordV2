import { useState } from "react";
import { useCreateBeneficiary } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { ArrowRight, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { NEIGHBORHOODS, SHELTERS_BY_NEIGHBORHOOD } from "@/lib/locations";

const INJURY_SEVERITIES = ["طفيفة", "متوسطة", "خطيرة"];
const INJURY_DETAILS = ["بتر", "شلل", "فقد أطراف", "فقد العين", "كلاهما", "أخرى"];

type Spouse = { name: string; nationalId: string; dateOfBirth: string; phone: string };
type Child = { name: string; nationalId: string; dateOfBirth: string; guardianName: string; guardianNationalId: string; guardianPhone: string };
type Patient = { name: string; nationalId: string; phone: string; condition: string; needs: string };
type Injured = { name: string; nationalId: string; phone: string; injuryDate: string; injuryType: string; injuryDetail: string; injuryDetailOther: string };
type AccountType = "bank" | "paypal" | "jawwal_pay";
type BankIdentifier = "mobile" | "iban";
type PaymentAcct = { accountType: AccountType; bankIdentifierType: BankIdentifier; accountValue: string };

const accountTypeLabels: Record<AccountType, string> = {
  bank: "بنك",
  paypal: "محفظة باي بال",
  jawwal_pay: "محفظة جوال بي",
};

const accountValueLabel = (acct: PaymentAcct): string => {
  if (acct.accountType === "bank") {
    return acct.bankIdentifierType === "mobile" ? "رقم الجوال" : "رقم الآيبان (IBAN)";
  }
  if (acct.accountType === "paypal") return "رقم الجوال لحساب باي بال";
  return "رقم الجوال لمحفظة جوال بي";
};

const accountValuePlaceholder = (acct: PaymentAcct): string => {
  if (acct.accountType === "bank") {
    return acct.bankIdentifierType === "mobile" ? "أدخل رقم الجوال" : "PS00 0000 0000 0000 0000 0000 00";
  }
  if (acct.accountType === "paypal") return "أدخل رقم الجوال";
  return "أدخل رقم الجوال";
};

export default function Register({ mode = "neighborhood" }: { mode?: "neighborhood" | "shelter" }) {
  const { toast } = useToast();
  const createBeneficiary = useCreateBeneficiary();

  const [successFileNumber, setSuccessFileNumber] = useState<string | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const [selectedShelter, setSelectedShelter] = useState<string>("");
  const isShelter = mode === "shelter";
  const shelterOptions = selectedBranchId ? (SHELTERS_BY_NEIGHBORHOOD[Number(selectedBranchId)] || []) : [];

  const [spouses, setSpouses] = useState<Spouse[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [injured, setInjured] = useState<Injured[]>([]);
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAcct[]>([]);

  const MAX_SPOUSES = 4;
  const emptySpouse = (): Spouse => ({ name: "", nationalId: "", dateOfBirth: "", phone: "" });
  const emptyChild = (): Child => ({ name: "", nationalId: "", dateOfBirth: "", guardianName: "", guardianNationalId: "", guardianPhone: "" });
  const emptyPatient = (): Patient => ({ name: "", nationalId: "", phone: "", condition: "", needs: "" });
  const emptyInjured = (): Injured => ({ name: "", nationalId: "", phone: "", injuryDate: "", injuryType: "", injuryDetail: "", injuryDetailOther: "" });
  const emptyPaymentAccount = (): PaymentAcct => ({ accountType: "bank", bankIdentifierType: "mobile", accountValue: "" });

  const updateSpouse = (i: number, field: keyof Spouse, value: string) =>
    setSpouses(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: value } : s));
  const updateChild = (i: number, field: keyof Child, value: string) =>
    setChildren(prev => prev.map((c, idx) => idx === i ? { ...c, [field]: value } : c));
  const updatePatient = (i: number, field: keyof Patient, value: string) =>
    setPatients(prev => prev.map((p, idx) => idx === i ? { ...p, [field]: value } : p));
  const updateInjured = (i: number, field: keyof Injured, value: string) =>
    setInjured(prev => prev.map((inj, idx) => idx === i ? { ...inj, [field]: value } : inj));
  const updatePaymentAccount = (i: number, patch: Partial<PaymentAcct>) =>
    setPaymentAccounts(prev => prev.map((a, idx) => idx === i ? { ...a, ...patch } : a));

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries()) as any;

    if (!selectedBranchId) {
      toast({ title: "خطأ", description: "يرجى اختيار الحي الحالي", variant: "destructive" });
      return;
    }

    if (isShelter && !selectedShelter) {
      toast({ title: "خطأ", description: "يرجى اختيار مركز الإيواء أو المخيم", variant: "destructive" });
      return;
    }

    const selectedBranch = NEIGHBORHOODS.find(b => b.id.toString() === selectedBranchId);
    data.branchId = Number(selectedBranchId);
    data.currentNeighborhood = selectedBranch?.name ?? "";
    data.shelterName = isShelter ? selectedShelter : null;
    if (data.familyMembersCount) data.familyMembersCount = Number(data.familyMembersCount);
    else data.familyMembersCount = 1;

    data.spouses = spouses.filter(s => s.name.trim());
    data.children = children.filter(c => c.name.trim());
    data.patients = patients.filter(p => p.name.trim());
    data.injured = injured
      .filter(inj => inj.name.trim())
      .map(inj => ({
        ...inj,
        injuryDetailOther: inj.injuryDetail === "أخرى" ? inj.injuryDetailOther : "",
      }));
    data.paymentAccounts = paymentAccounts
      .filter(a => a.accountValue.trim())
      .map(a => ({
        accountType: a.accountType,
        bankIdentifierType: a.accountType === "bank" ? a.bankIdentifierType : null,
        accountValue: a.accountValue.trim(),
      }));

    try {
      const result = await createBeneficiary.mutateAsync({ data });
      setSuccessFileNumber(result.fileNumber);
      window.scrollTo(0, 0);
    } catch (err) {
      const apiMessage =
        err && typeof err === "object" && "data" in err
          ? (err as { data?: { error?: string } }).data?.error
          : undefined;
      toast({
        title: "خطأ في التسجيل",
        description: apiMessage || "يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى",
        variant: "destructive",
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
              تم استلام طلبك وهو الآن قيد المراجعة. يرجى الاحتفاظ برقم الملف التالي:
            </p>
            <div className="bg-gray-100 p-4 rounded-lg font-mono text-3xl font-bold tracking-wider text-primary">
              {successFileNumber}
            </div>
            <div className="pt-4 flex gap-4 justify-center">
              <Link href="/"><Button>العودة للرئيسية</Button></Link>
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
            <CardTitle className="text-2xl">{isShelter ? "تسجيل مستفيد - مراكز الإيواء والمخيمات" : "تسجيل مستفيد - الأحياء"}</CardTitle>
            <CardDescription>يرجى تعبئة كافة البيانات بدقة لضمان معالجة طلبك بشكل أسرع</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">

              {/* القسم الأول: البيانات الشخصية */}
              <section className="space-y-4">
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
                        <SelectItem value="متعدد الزوجات">متعدد الزوجات</SelectItem>
                        <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40 عام</SelectItem>
                        <SelectItem value="مطلق">مطلق</SelectItem>
                        <SelectItem value="أرملة">أرملة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="familyMembersCount">عدد أفراد الأسرة الإجمالي</Label>
                    <Input id="familyMembersCount" name="familyMembersCount" type="number" min="1" defaultValue="1" />
                  </div>
                </div>
              </section>

              {/* القسم الثاني: بيانات السكن */}
              <section className="space-y-4">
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
                    <Label>الحي الحالي <span className="text-red-500">*</span></Label>
                    <Select value={selectedBranchId} onValueChange={(v) => { setSelectedBranchId(v); setSelectedShelter(""); }} required>
                      <SelectTrigger><SelectValue placeholder="اختر الحي" /></SelectTrigger>
                      <SelectContent>
                        {NEIGHBORHOODS.map(n => (
                          <SelectItem key={n.id} value={n.id.toString()}>{n.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {isShelter && (
                    <div className="space-y-2">
                      <Label>مركز الإيواء / المخيم <span className="text-red-500">*</span></Label>
                      <Select value={selectedShelter} onValueChange={setSelectedShelter} disabled={!selectedBranchId} required>
                        <SelectTrigger><SelectValue placeholder={selectedBranchId ? "اختر المركز أو المخيم" : "اختر الحي أولاً"} /></SelectTrigger>
                        <SelectContent>
                          {shelterOptions.map(s => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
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
              </section>

              {/* القسم الثالث: بيانات الزوجات */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">بيانات الزوجات</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={spouses.length >= MAX_SPOUSES}
                    onClick={() => setSpouses(prev => prev.length < MAX_SPOUSES ? [...prev, emptySpouse()] : prev)}
                  >
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة زوجة
                  </Button>
                </div>
                <p className="text-sm text-gray-500">يُعبَّأ هذا القسم في حال وجود زوجة (حتى أربع زوجات كحد أقصى)</p>
                {spouses.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا توجد زوجات مضافات بعد</p>
                )}
                {spouses.map((spouse, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setSpouses(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">الزوجة {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>اسم الزوجة الرباعي <span className="text-red-500">*</span></Label>
                        <Input value={spouse.name} onChange={e => updateSpouse(i, "name", e.target.value)} placeholder="الاسم الرباعي" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم هوية الزوجة</Label>
                        <Input value={spouse.nationalId} onChange={e => updateSpouse(i, "nationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>تاريخ ميلاد الزوجة</Label>
                        <Input type="date" value={spouse.dateOfBirth} onChange={e => updateSpouse(i, "dateOfBirth", e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>جوال الزوجة</Label>
                        <Input value={spouse.phone} onChange={e => updateSpouse(i, "phone", e.target.value)} dir="ltr" className="text-right" placeholder="05xxxxxxxx" />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* القسم الرابع: الأطفال دون 15 سنة */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">الأطفال (دون 15 سنة)</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => setChildren(prev => [...prev, emptyChild()])}>
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة طفل
                  </Button>
                </div>
                {children.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا يوجد أطفال مضافون بعد</p>
                )}
                {children.map((child, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setChildren(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">الطفل {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label>اسم الطفل <span className="text-red-500">*</span></Label>
                        <Input value={child.name} onChange={e => updateChild(i, "name", e.target.value)} placeholder="الاسم الرباعي" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الهوية</Label>
                        <Input value={child.nationalId} onChange={e => updateChild(i, "nationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>تاريخ الميلاد</Label>
                        <Input type="date" value={child.dateOfBirth} onChange={e => updateChild(i, "dateOfBirth", e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>اسم ولي الأمر</Label>
                        <Input value={child.guardianName} onChange={e => updateChild(i, "guardianName", e.target.value)} placeholder="الاسم الرباعي" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم هوية ولي الأمر</Label>
                        <Input value={child.guardianNationalId} onChange={e => updateChild(i, "guardianNationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم جوال ولي الأمر</Label>
                        <Input value={child.guardianPhone} onChange={e => updateChild(i, "guardianPhone", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* القسم الخامس: المرضى */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">المرضى</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => setPatients(prev => [...prev, emptyPatient()])}>
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة مريض
                  </Button>
                </div>
                {patients.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا يوجد مرضى مضافون بعد</p>
                )}
                {patients.map((patient, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setPatients(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">المريض {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>الاسم الرباعي <span className="text-red-500">*</span></Label>
                        <Input value={patient.name} onChange={e => updatePatient(i, "name", e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الهوية</Label>
                        <Input value={patient.nationalId} onChange={e => updatePatient(i, "nationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الجوال</Label>
                        <Input value={patient.phone} onChange={e => updatePatient(i, "phone", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>الحالة المرضية</Label>
                        <Input value={patient.condition} onChange={e => updatePatient(i, "condition", e.target.value)} placeholder="مثال: سكري، ضغط..." />
                      </div>
                      <div className="space-y-1 md:col-span-2">
                        <Label>الاحتياجات الطبية</Label>
                        <Input value={patient.needs} onChange={e => updatePatient(i, "needs", e.target.value)} placeholder="مثال: دواء منتظم، جلسات علاج..." />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* القسم السادس: الجرحى */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">الجرحى</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => setInjured(prev => [...prev, emptyInjured()])}>
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة جريح
                  </Button>
                </div>
                {injured.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا يوجد جرحى مضافون بعد</p>
                )}
                {injured.map((inj, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setInjured(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">الجريح {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>الاسم الرباعي <span className="text-red-500">*</span></Label>
                        <Input value={inj.name} onChange={e => updateInjured(i, "name", e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الهوية</Label>
                        <Input value={inj.nationalId} onChange={e => updateInjured(i, "nationalId", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>رقم الجوال</Label>
                        <Input value={inj.phone} onChange={e => updateInjured(i, "phone", e.target.value)} dir="ltr" className="text-right" />
                      </div>
                      <div className="space-y-1">
                        <Label>تاريخ الإصابة</Label>
                        <Input type="date" value={inj.injuryDate} onChange={e => updateInjured(i, "injuryDate", e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label>نوع الإصابة</Label>
                        <Select value={inj.injuryType} onValueChange={v => updateInjured(i, "injuryType", v)}>
                          <SelectTrigger><SelectValue placeholder="اختر نوع الإصابة" /></SelectTrigger>
                          <SelectContent>
                            {INJURY_SEVERITIES.map(s => (
                              <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label>تفصيل الإصابة</Label>
                        <Select value={inj.injuryDetail} onValueChange={v => updateInjured(i, "injuryDetail", v)}>
                          <SelectTrigger><SelectValue placeholder="اختر تفصيل الإصابة" /></SelectTrigger>
                          <SelectContent>
                            {INJURY_DETAILS.map(d => (
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {inj.injuryDetail === "أخرى" && (
                        <div className="space-y-1 md:col-span-2">
                          <Label>تفصيل الإصابة (أخرى)</Label>
                          <Input value={inj.injuryDetailOther} onChange={e => updateInjured(i, "injuryDetailOther", e.target.value)} placeholder="يرجى كتابة تفصيل الإصابة" />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </section>

              {/* القسم السابع: حسابات استلام المساعدات */}
              <section className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">اضافة حساب مالي</h3>
                  <Button type="button" variant="outline" size="sm" onClick={() => setPaymentAccounts(prev => [...prev, emptyPaymentAccount()])}>
                    <Plus className="h-4 w-4 ml-1" />
                    إضافة حساب
                  </Button>
                </div>
                <p className="text-sm text-gray-500">أضف حساباً بنكياً أو محفظة إلكترونية لاستلام المساعدات المالية (اختياري)</p>
                {paymentAccounts.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-2">لا توجد حسابات مضافة بعد</p>
                )}
                {paymentAccounts.map((acct, i) => (
                  <div key={i} className="border rounded-lg p-4 space-y-3 bg-gray-50 relative">
                    <button
                      type="button"
                      className="absolute top-3 left-3 text-gray-400 hover:text-red-500 transition-colors"
                      onClick={() => setPaymentAccounts(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <p className="font-medium text-sm text-gray-600">الحساب {i + 1}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>نوع الحساب <span className="text-red-500">*</span></Label>
                        <Select
                          value={acct.accountType}
                          onValueChange={(v) => updatePaymentAccount(i, { accountType: v as AccountType, accountValue: "" })}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {(Object.keys(accountTypeLabels) as AccountType[]).map(type => (
                              <SelectItem key={type} value={type}>{accountTypeLabels[type]}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {acct.accountType === "bank" && (
                        <div className="space-y-1">
                          <Label>طريقة استلام الحوالة البنكية <span className="text-red-500">*</span></Label>
                          <Select
                            value={acct.bankIdentifierType}
                            onValueChange={(v) => updatePaymentAccount(i, { bankIdentifierType: v as BankIdentifier, accountValue: "" })}
                          >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="mobile">رقم الجوال</SelectItem>
                              <SelectItem value="iban">رقم الآيبان (IBAN)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <div className="space-y-1 md:col-span-2">
                        <Label>{accountValueLabel(acct)} <span className="text-red-500">*</span></Label>
                        <Input
                          value={acct.accountValue}
                          onChange={e => updatePaymentAccount(i, { accountValue: e.target.value })}
                          placeholder={accountValuePlaceholder(acct)}
                          dir={acct.accountType === "bank" && acct.bankIdentifierType === "iban" ? "ltr" : "rtl"}
                          className={acct.accountType === "bank" && acct.bankIdentifierType === "iban" ? "text-right" : ""}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* ملاحظات */}
              <div className="space-y-2">
                <Label htmlFor="notes">ملاحظات إضافية (اختياري)</Label>
                <Textarea id="notes" name="notes" className="min-h-[100px]" />
              </div>

              <div className="pt-4">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full md:w-auto"
                  disabled={createBeneficiary.isPending}
                >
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
