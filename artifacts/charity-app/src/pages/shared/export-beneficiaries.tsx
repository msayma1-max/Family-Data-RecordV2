import { useState } from "react";
import {
  exportBeneficiaries,
  exportChildren,
  exportPatients,
  exportInjured,
  useListBranches,
  useListAssistanceTypes,
  type ExportBeneficiariesParams,
  type ExportChildrenParams,
  type ExportPatientsParams,
  type ExportInjuredParams,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, Loader2, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  exportBeneficiariesToXlsx,
  exportChildrenToXlsx,
  exportPatientsToXlsx,
  exportInjuredToXlsx,
} from "@/lib/beneficiary-excel";

type ExportType = "beneficiaries" | "children" | "injured" | "patients";

interface ExportBeneficiariesPageProps {
  isAdmin?: boolean;
}

export default function ExportBeneficiariesPage({ isAdmin = false }: ExportBeneficiariesPageProps) {
  const { toast } = useToast();
  const { data: branches } = useListBranches();
  const { data: assistanceTypes } = useListAssistanceTypes();

  const [exportType, setExportType] = useState<ExportType>("beneficiaries");
  const [selectedBranches, setSelectedBranches] = useState<number[]>([]);
  const [socialStatus, setSocialStatus] = useState("all");
  const [residencyStatus, setResidencyStatus] = useState("all");
  const [aidCondition, setAidCondition] = useState("all");
  const [lastAidBefore, setLastAidBefore] = useState("");
  const [assistanceTypeMode, setAssistanceTypeMode] = useState("all");
  const [assistanceTypeId, setAssistanceTypeId] = useState<string>("");
  const [dateField, setDateField] = useState("assistance");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [ageFrom, setAgeFrom] = useState("");
  const [ageTo, setAgeTo] = useState("");
  const [injurySeverity, setInjurySeverity] = useState("all");
  const [isExporting, setIsExporting] = useState(false);

  const isBeneficiaries = exportType === "beneficiaries";

  const toggleBranch = (id: number, checked: boolean) => {
    setSelectedBranches((prev) => (checked ? [...prev, id] : prev.filter((b) => b !== id)));
  };

  const exportBeneficiariesData = async (): Promise<number> => {
    if (aidCondition === "last_before" && !lastAidBefore) {
      toast({ title: "يرجى تحديد التاريخ", description: "اختر تاريخاً لشرط آخر مساعدة قبل تاريخ معين", variant: "destructive" });
      return -1;
    }
    if (assistanceTypeMode !== "all" && !assistanceTypeId) {
      toast({ title: "يرجى اختيار نوع المساعدة", variant: "destructive" });
      return -1;
    }

    const params: ExportBeneficiariesParams = {};
    if (isAdmin && selectedBranches.length > 0) params.branchIds = selectedBranches.join(",");
    if (socialStatus !== "all") params.socialStatus = socialStatus;
    if (residencyStatus !== "all") params.residencyStatus = residencyStatus;
    if (aidCondition !== "all") {
      params.aidCondition = aidCondition;
      if (aidCondition === "last_before") params.lastAidBefore = lastAidBefore;
    }
    if (assistanceTypeMode !== "all") {
      params.assistanceTypeMode = assistanceTypeMode;
      params.assistanceTypeId = Number(assistanceTypeId);
    }
    if (dateFrom || dateTo) params.dateField = dateField;
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;

    const data = await exportBeneficiaries(params);
    if (!data || data.length === 0) return 0;
    exportBeneficiariesToXlsx(data);
    return data.length;
  };

  const exportChildrenData = async (): Promise<number> => {
    if (ageFrom !== "" && ageTo !== "" && Number(ageFrom) > Number(ageTo)) {
      toast({ title: "نطاق عمر غير صحيح", description: "العمر الأدنى يجب أن يكون أقل من أو يساوي العمر الأقصى", variant: "destructive" });
      return -1;
    }
    const params: ExportChildrenParams = {};
    if (isAdmin && selectedBranches.length > 0) params.branchIds = selectedBranches.join(",");
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    if (ageFrom !== "") params.ageFrom = Number(ageFrom);
    if (ageTo !== "") params.ageTo = Number(ageTo);
    const data = await exportChildren(params);
    if (!data || data.length === 0) return 0;
    exportChildrenToXlsx(data);
    return data.length;
  };

  const exportInjuredData = async (): Promise<number> => {
    const params: ExportInjuredParams = {};
    if (isAdmin && selectedBranches.length > 0) params.branchIds = selectedBranches.join(",");
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    if (injurySeverity !== "all") params.injuryType = injurySeverity;
    const data = await exportInjured(params);
    if (!data || data.length === 0) return 0;
    exportInjuredToXlsx(data);
    return data.length;
  };

  const exportPatientsData = async (): Promise<number> => {
    const params: ExportPatientsParams = {};
    if (isAdmin && selectedBranches.length > 0) params.branchIds = selectedBranches.join(",");
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    const data = await exportPatients(params);
    if (!data || data.length === 0) return 0;
    exportPatientsToXlsx(data);
    return data.length;
  };

  const handleExport = async () => {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      toast({ title: "نطاق تاريخ غير صحيح", description: "تاريخ البداية يجب أن يسبق تاريخ النهاية", variant: "destructive" });
      return;
    }

    setIsExporting(true);
    try {
      let count = 0;
      if (exportType === "beneficiaries") count = await exportBeneficiariesData();
      else if (exportType === "children") count = await exportChildrenData();
      else if (exportType === "injured") count = await exportInjuredData();
      else count = await exportPatientsData();

      if (count === -1) return;
      if (count === 0) {
        toast({ title: "لا توجد بيانات", description: "لا توجد سجلات مطابقة للفلاتر المحددة" });
        return;
      }
      toast({ title: "تم التصدير بنجاح", description: `تم تصدير ${count} سجل إلى ملف Excel` });
    } catch {
      toast({ title: "فشل التصدير", description: "حدث خطأ أثناء تصدير البيانات", variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">تصدير البيانات</h2>
        <p className="text-sm text-gray-500 mt-1">اختر نوع التصدير والفلاتر المطلوبة ثم صدّر البيانات إلى ملف Excel</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">فلاتر التصدير</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>نوع التصدير</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: "beneficiaries", label: "المستفيدون" },
                  { value: "children", label: "الأطفال" },
                  { value: "injured", label: "الجرحى" },
                  { value: "patients", label: "المرضى والمصابون" },
                ] as { value: ExportType; label: string }[]
              ).map((t) => (
                <Button
                  key={t.value}
                  type="button"
                  variant={exportType === t.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setExportType(t.value)}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>

          {!isBeneficiaries && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-gray-600"
              onClick={() => setExportType("beneficiaries")}
            >
              <ArrowRight className="ml-1 h-4 w-4" />
              العودة لفلاتر تصدير المستفيدين
            </Button>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {isBeneficiaries && (
              <div className="space-y-2">
                <Label>نوع التاريخ</Label>
                <Select value={dateField} onValueChange={setDateField}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assistance">تاريخ استلام المساعدة</SelectItem>
                    <SelectItem value="registration">تاريخ التسجيل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>{isBeneficiaries ? "من تاريخ" : "تاريخ التسجيل من"}</Label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{isBeneficiaries ? "إلى تاريخ" : "تاريخ التسجيل إلى"}</Label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </div>
          </div>

          {exportType === "children" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>العمر من (بالسنوات)</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="مثال: 1"
                  value={ageFrom}
                  onChange={(e) => setAgeFrom(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>العمر إلى (بالسنوات)</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="مثال: 6"
                  value={ageTo}
                  onChange={(e) => setAgeTo(e.target.value)}
                />
              </div>
              <p className="text-xs text-gray-500 md:col-span-2">
                مثال: للأطفال أقل من سنة ضع العمر من 0 إلى 0، ومن سنة حتى 6 سنوات ضع من 1 إلى 6
              </p>
            </div>
          )}

          {exportType === "injured" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>حالة الإصابة</Label>
                <Select value={injurySeverity} onValueChange={setInjurySeverity}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="طفيفة">طفيفة</SelectItem>
                    <SelectItem value="متوسطة">متوسطة</SelectItem>
                    <SelectItem value="خطيرة">خطيرة</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {isAdmin && (
            <div className="space-y-2">
              <Label>الأحياء (اتركها فارغة لتصدير جميع الأحياء)</Label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {(branches || []).map((b) => (
                  <label key={b.id} className="flex items-center gap-2 cursor-pointer text-sm border rounded-md px-3 py-2 hover:bg-gray-50">
                    <Checkbox
                      checked={selectedBranches.includes(b.id)}
                      onCheckedChange={(c) => toggleBranch(b.id, c === true)}
                    />
                    {b.name}
                  </label>
                ))}
              </div>
            </div>
          )}

          {isBeneficiaries && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>الحالة الاجتماعية</Label>
                  <Select value={socialStatus} onValueChange={setSocialStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الحالات</SelectItem>
                      <SelectItem value="متزوج">متزوج</SelectItem>
                      <SelectItem value="متعدد الزوجات">متعدد الزوجات</SelectItem>
                      <SelectItem value="أعزب فوق 40 عام">أعزب فوق 40 عام</SelectItem>
                      <SelectItem value="مطلق">مطلق</SelectItem>
                      <SelectItem value="أرملة">أرملة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>حالة النزوح</Label>
                  <Select value={residencyStatus} onValueChange={setResidencyStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      <SelectItem value="نازح">نازح</SelectItem>
                      <SelectItem value="مقيم">مقيم</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>شرط المساعدات</Label>
                  <Select value={aidCondition} onValueChange={setAidCondition}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      <SelectItem value="never_received">لم يستلم أي مساعدة</SelectItem>
                      <SelectItem value="received">استلم مساعدة واحدة على الأقل</SelectItem>
                      <SelectItem value="last_before">آخر مساعدة قبل تاريخ معين</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {aidCondition === "last_before" && (
                  <div className="space-y-2">
                    <Label>التاريخ</Label>
                    <Input type="date" value={lastAidBefore} onChange={(e) => setLastAidBefore(e.target.value)} />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>حسب نوع المساعدة</Label>
                  <Select value={assistanceTypeMode} onValueChange={setAssistanceTypeMode}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      <SelectItem value="received_type">استلم نوعاً محدداً</SelectItem>
                      <SelectItem value="not_received_type">لم يستلم نوعاً محدداً</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {assistanceTypeMode !== "all" && (
                  <div className="space-y-2">
                    <Label>نوع المساعدة</Label>
                    <Select value={assistanceTypeId} onValueChange={setAssistanceTypeId}>
                      <SelectTrigger><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                      <SelectContent>
                        {(assistanceTypes || []).map((t) => (
                          <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </>
          )}

          <div className="flex justify-end pt-2">
            <Button onClick={handleExport} disabled={isExporting} className="min-w-[160px]">
              {isExporting ? (
                <><Loader2 className="ml-2 h-4 w-4 animate-spin" /> جاري التصدير...</>
              ) : (
                <><Download className="ml-2 h-4 w-4" /> تصدير إلى Excel</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
