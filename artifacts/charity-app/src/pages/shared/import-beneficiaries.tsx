import { useRef, useState } from "react";
import {
  useImportBeneficiaries,
  useListBranches,
  getListBeneficiariesQueryKey,
  type BeneficiaryImportRow,
  type BeneficiaryImportResult,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, FileDown, Loader2, FileSpreadsheet, CheckCircle2, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { parseImportFile, downloadImportTemplate } from "@/lib/beneficiary-excel";

interface ImportBeneficiariesPageProps {
  isAdmin?: boolean;
}

export default function ImportBeneficiariesPage({ isAdmin = false }: ImportBeneficiariesPageProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: branches } = useListBranches();
  const importMutation = useImportBeneficiaries();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<BeneficiaryImportRow[]>([]);
  const [unmatchedHeaders, setUnmatchedHeaders] = useState<string[]>([]);
  const [targetBranchId, setTargetBranchId] = useState<string>("");
  const [result, setResult] = useState<BeneficiaryImportResult | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const resetFile = () => {
    setFileName("");
    setRows([]);
    setUnmatchedHeaders([]);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null);
    setIsParsing(true);
    try {
      const parsed = await parseImportFile(file);
      setFileName(file.name);
      setRows(parsed.rows);
      setUnmatchedHeaders(parsed.unmatchedHeaders);
      if (parsed.rows.length === 0) {
        toast({ title: "الملف فارغ", description: "لم يتم العثور على بيانات صالحة في الملف", variant: "destructive" });
      }
    } catch {
      toast({ title: "تعذر قراءة الملف", description: "تأكد من أن الملف بصيغة Excel صحيحة", variant: "destructive" });
      resetFile();
    } finally {
      setIsParsing(false);
    }
  };

  const handleImport = async () => {
    if (rows.length === 0) return;
    if (isAdmin && !targetBranchId) {
      toast({ title: "يرجى اختيار الشعبة المستهدفة", variant: "destructive" });
      return;
    }

    try {
      const res = await importMutation.mutateAsync({
        data: {
          rows,
          targetBranchId: isAdmin ? Number(targetBranchId) : undefined,
        },
      });
      setResult(res);
      queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
      toast({
        title: "اكتمل الاستيراد",
        description: `تمت إضافة ${res.created} مستفيد، وتم تجاهل ${res.skipped}`,
      });
    } catch {
      toast({ title: "فشل الاستيراد", description: "حدث خطأ أثناء استيراد البيانات", variant: "destructive" });
    }
  };

  const previewRows = rows.slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">تغذية البيانات (استيراد من Excel)</h2>
        <p className="text-sm text-gray-500 mt-1">
          ارفع ملف Excel يحتوي على بيانات المستفيدين. حمّل القالب أولاً للتأكد من تطابق الأعمدة.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">خطوات الاستيراد</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={downloadImportTemplate}>
              <FileDown className="ml-2 h-4 w-4" />
              تحميل القالب
            </Button>
            <span className="text-sm text-gray-500">القالب يحتوي على أسماء الأعمدة المطلوبة بالترتيب الصحيح</span>
          </div>

          {isAdmin && (
            <div className="space-y-2 max-w-sm">
              <Label>الشعبة المستهدفة</Label>
              <Select value={targetBranchId} onValueChange={setTargetBranchId}>
                <SelectTrigger><SelectValue placeholder="اختر الشعبة" /></SelectTrigger>
                <SelectContent>
                  {(branches || []).map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">سيتم إضافة جميع السجلات إلى هذه الشعبة</p>
            </div>
          )}

          <div className="space-y-2">
            <Label>ملف Excel</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-600 file:ml-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
            />
            {isParsing && (
              <p className="text-sm text-gray-500 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> جاري قراءة الملف...</p>
            )}
            {fileName && !isParsing && (
              <p className="text-sm text-gray-700 flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                {fileName} — {rows.length} صف صالح
              </p>
            )}
          </div>

          {unmatchedHeaders.length > 0 && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>أعمدة غير معروفة سيتم تجاهلها</AlertTitle>
              <AlertDescription>{unmatchedHeaders.join("، ")}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {previewRows.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">معاينة البيانات ({rows.length} صف)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border rounded-md overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>الاسم الرباعي</TableHead>
                    <TableHead>رقم الهوية</TableHead>
                    <TableHead>رقم الجوال</TableHead>
                    <TableHead>الحالة الاجتماعية</TableHead>
                    <TableHead>أفراد الأسرة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewRows.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-gray-400">{i + 1}</TableCell>
                      <TableCell className="font-medium">{r.fullName || <span className="text-red-500">ناقص</span>}</TableCell>
                      <TableCell dir="ltr" className="text-right">{r.nationalId || <span className="text-red-500">ناقص</span>}</TableCell>
                      <TableCell dir="ltr" className="text-right">{r.phone || <span className="text-red-500">ناقص</span>}</TableCell>
                      <TableCell>{r.socialStatus || "-"}</TableCell>
                      <TableCell className="text-center">{r.familyMembersCount ?? "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {rows.length > previewRows.length && (
              <p className="text-sm text-gray-500 mt-2">يتم عرض أول {previewRows.length} صفوف فقط من إجمالي {rows.length}</p>
            )}
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={resetFile} disabled={importMutation.isPending}>إلغاء</Button>
              <Button onClick={handleImport} disabled={importMutation.isPending} className="min-w-[150px]">
                {importMutation.isPending ? (
                  <><Loader2 className="ml-2 h-4 w-4 animate-spin" /> جاري الاستيراد...</>
                ) : (
                  <><Upload className="ml-2 h-4 w-4" /> استيراد {rows.length} سجل</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">نتيجة الاستيراد</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 text-green-700 bg-green-50 rounded-md px-4 py-2">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-semibold">{result.created}</span> سجل تمت إضافته
              </div>
              <div className="flex items-center gap-2 text-amber-700 bg-amber-50 rounded-md px-4 py-2">
                <AlertTriangle className="h-5 w-5" />
                <span className="font-semibold">{result.skipped}</span> سجل تم تجاهله
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="border rounded-md overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>الصف</TableHead>
                      <TableHead>رقم الهوية</TableHead>
                      <TableHead>السبب</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.errors.map((err, i) => (
                      <TableRow key={i}>
                        <TableCell>{err.row}</TableCell>
                        <TableCell dir="ltr" className="text-right">{err.nationalId || "-"}</TableCell>
                        <TableCell className="text-red-600">{err.message}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            <div className="flex justify-end">
              <Button variant="outline" onClick={resetFile}>استيراد ملف آخر</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
