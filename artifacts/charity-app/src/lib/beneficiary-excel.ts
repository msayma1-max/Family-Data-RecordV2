import * as XLSX from "xlsx";
import type {
  Beneficiary,
  BeneficiaryImportRow,
  ChildExportRow,
  PatientExportRow,
  InjuredExportRow,
} from "@workspace/api-client-react";

const STATUS_LABELS: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  active: "نشط",
};

// Columns used when EXPORTING beneficiaries to a spreadsheet (read-only view).
const EXPORT_COLUMNS: { header: string; value: (b: Beneficiary) => string | number }[] = [
  { header: "رقم الملف", value: (b) => b.fileNumber ?? "" },
  { header: "الاسم الرباعي", value: (b) => b.fullName ?? "" },
  { header: "رقم الهوية", value: (b) => b.nationalId ?? "" },
  { header: "رقم الجوال", value: (b) => b.phone ?? "" },
  { header: "تاريخ الميلاد", value: (b) => b.dateOfBirth ?? "" },
  { header: "الجنس", value: (b) => b.gender ?? "" },
  { header: "الحالة الاجتماعية", value: (b) => b.socialStatus ?? "" },
  { header: "عدد أفراد الأسرة", value: (b) => b.familyMembersCount ?? "" },
  { header: "اسم الزوج/الزوجة", value: (b) => b.spouseName ?? "" },
  { header: "هوية الزوج/الزوجة", value: (b) => b.spouseNationalId ?? "" },
  { header: "تاريخ ميلاد الزوج/الزوجة", value: (b) => b.spouseDateOfBirth ?? "" },
  { header: "رقم جوال الزوج/الزوجة", value: (b) => b.spousePhone ?? "" },
  { header: "صفة الإقامة", value: (b) => b.residencyStatus ?? "" },
  { header: "المنطقة الأصلية", value: (b) => b.originalArea ?? "" },
  { header: "العنوان الأصلي", value: (b) => b.originalAddress ?? "" },
  { header: "الحي الحالي", value: (b) => b.currentNeighborhood ?? "" },
  { header: "نوع السكن", value: (b) => b.housingType ?? "" },
  { header: "الأضرار", value: (b) => b.propertyDamage ?? "" },
  { header: "الحي", value: (b) => b.branchName ?? "" },
  { header: "حالة الملف", value: (b) => STATUS_LABELS[b.status] ?? b.status ?? "" },
  { header: "عدد الاستفادات", value: (b) => b.assistanceCount ?? 0 },
  { header: "تاريخ آخر مساعدة", value: (b) => (b.lastAssistanceDate ? b.lastAssistanceDate.slice(0, 10) : "") },
  { header: "ملاحظات", value: (b) => b.notes ?? "" },
  { header: "تاريخ التسجيل", value: (b) => (b.createdAt ? b.createdAt.slice(0, 10) : "") },
];

// Arabic header -> import field. Only fields accepted by the import endpoint.
type ImportField = keyof BeneficiaryImportRow;
const IMPORT_HEADER_MAP: Record<string, ImportField> = {
  "الاسم الرباعي": "fullName",
  "رقم الهوية": "nationalId",
  "رقم الجوال": "phone",
  "تاريخ الميلاد": "dateOfBirth",
  "الجنس": "gender",
  "الحالة الاجتماعية": "socialStatus",
  "عدد أفراد الأسرة": "familyMembersCount",
  "اسم الزوج/الزوجة": "spouseName",
  "هوية الزوج/الزوجة": "spouseNationalId",
  "تاريخ ميلاد الزوج/الزوجة": "spouseDateOfBirth",
  "رقم جوال الزوج/الزوجة": "spousePhone",
  "صفة الإقامة": "residencyStatus",
  "المنطقة الأصلية": "originalArea",
  "العنوان الأصلي": "originalAddress",
  "الحي الحالي": "currentNeighborhood",
  "نوع السكن": "housingType",
  "الأضرار": "propertyDamage",
  "ملاحظات": "notes",
};

// Ordered list of import headers (used for the downloadable template).
const IMPORT_HEADERS = Object.keys(IMPORT_HEADER_MAP);

function makeRtlWorkbook(ws: XLSX.WorkSheet, sheetName: string): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return wb;
}

function autoFitColumns(rows: (string | number)[][]): XLSX.ColInfo[] {
  const colCount = rows[0]?.length ?? 0;
  const widths: number[] = new Array(colCount).fill(10);
  for (const row of rows) {
    row.forEach((cell, i) => {
      const len = String(cell ?? "").length;
      if (len + 2 > widths[i]) widths[i] = Math.min(len + 2, 40);
    });
  }
  return widths.map((w) => ({ wch: w }));
}

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function exportBeneficiariesToXlsx(beneficiaries: Beneficiary[], filenamePrefix = "المستفيدين"): void {
  const header = EXPORT_COLUMNS.map((c) => c.header);
  const body = beneficiaries.map((b) => EXPORT_COLUMNS.map((c) => c.value(b)));
  const aoa: (string | number)[][] = [header, ...body];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = autoFitColumns(aoa);
  const wb = makeRtlWorkbook(ws, "المستفيدين");
  XLSX.writeFile(wb, `${filenamePrefix}-${timestamp()}.xlsx`);
}

// Shared beneficiary-context columns prepended to every sub-entity export.
const BENEFICIARY_CONTEXT_COLUMNS: {
  header: string;
  value: (r: ChildExportRow | PatientExportRow | InjuredExportRow) => string;
}[] = [
  { header: "رقم الملف", value: (r) => r.fileNumber ?? "" },
  { header: "اسم المستفيد", value: (r) => r.beneficiaryName ?? "" },
  { header: "هوية المستفيد", value: (r) => r.beneficiaryNationalId ?? "" },
  { header: "جوال المستفيد", value: (r) => r.beneficiaryPhone ?? "" },
  { header: "الحي", value: (r) => r.branchName ?? "" },
  { header: "الحي الحالي", value: (r) => r.currentNeighborhood ?? "" },
  { header: "تاريخ التسجيل", value: (r) => (r.registeredAt ? r.registeredAt.slice(0, 10) : "") },
];

const CHILD_COLUMNS: { header: string; value: (r: ChildExportRow) => string }[] = [
  { header: "اسم الطفل", value: (r) => r.name ?? "" },
  { header: "رقم هوية الطفل", value: (r) => r.nationalId ?? "" },
  { header: "تاريخ ميلاد الطفل", value: (r) => r.dateOfBirth ?? "" },
  { header: "اسم ولي الأمر", value: (r) => r.guardianName ?? "" },
  { header: "هوية ولي الأمر", value: (r) => r.guardianNationalId ?? "" },
  { header: "جوال ولي الأمر", value: (r) => r.guardianPhone ?? "" },
];

const PATIENT_COLUMNS: { header: string; value: (r: PatientExportRow) => string }[] = [
  { header: "اسم المريض", value: (r) => r.name ?? "" },
  { header: "رقم هوية المريض", value: (r) => r.nationalId ?? "" },
  { header: "رقم الجوال", value: (r) => r.phone ?? "" },
  { header: "الحالة المرضية", value: (r) => r.condition ?? "" },
  { header: "الاحتياجات", value: (r) => r.needs ?? "" },
];

const INJURED_COLUMNS: { header: string; value: (r: InjuredExportRow) => string }[] = [
  { header: "اسم المصاب", value: (r) => r.name ?? "" },
  { header: "رقم هوية المصاب", value: (r) => r.nationalId ?? "" },
  { header: "رقم الجوال", value: (r) => r.phone ?? "" },
  { header: "تاريخ الإصابة", value: (r) => (r.injuryDate ? r.injuryDate.slice(0, 10) : "") },
  { header: "شدة الإصابة", value: (r) => r.injuryType ?? "" },
  { header: "نوع الإصابة", value: (r) => r.injuryDetail ?? "" },
  { header: "تفاصيل أخرى", value: (r) => r.injuryDetailOther ?? "" },
];

function writeSubEntitySheet<T extends ChildExportRow | PatientExportRow | InjuredExportRow>(
  rows: T[],
  entityColumns: { header: string; value: (r: T) => string }[],
  sheetName: string,
  filenamePrefix: string,
): void {
  const header = [
    ...BENEFICIARY_CONTEXT_COLUMNS.map((c) => c.header),
    ...entityColumns.map((c) => c.header),
  ];
  const body = rows.map((r) => [
    ...BENEFICIARY_CONTEXT_COLUMNS.map((c) => c.value(r)),
    ...entityColumns.map((c) => c.value(r)),
  ]);
  const aoa: (string | number)[][] = [header, ...body];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = autoFitColumns(aoa);
  const wb = makeRtlWorkbook(ws, sheetName);
  XLSX.writeFile(wb, `${filenamePrefix}-${timestamp()}.xlsx`);
}

export function exportChildrenToXlsx(rows: ChildExportRow[]): void {
  writeSubEntitySheet(rows, CHILD_COLUMNS, "الأطفال", "الأطفال");
}

export function exportPatientsToXlsx(rows: PatientExportRow[]): void {
  writeSubEntitySheet(rows, PATIENT_COLUMNS, "المرضى", "المرضى-والمصابين");
}

export function exportInjuredToXlsx(rows: InjuredExportRow[]): void {
  writeSubEntitySheet(rows, INJURED_COLUMNS, "الجرحى", "الجرحى");
}

export function downloadImportTemplate(): void {
  const example: (string | number)[] = IMPORT_HEADERS.map((h) => {
    const field = IMPORT_HEADER_MAP[h];
    switch (field) {
      case "fullName":
        return "محمد أحمد علي حسن";
      case "nationalId":
        return "900000000";
      case "phone":
        return "0599000000";
      case "familyMembersCount":
        return 5;
      case "gender":
        return "ذكر";
      case "socialStatus":
        return "متزوج";
      default:
        return "";
    }
  });
  const aoa: (string | number)[][] = [IMPORT_HEADERS, example];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = autoFitColumns(aoa);
  const wb = makeRtlWorkbook(ws, "قالب الاستيراد");
  XLSX.writeFile(wb, "قالب-استيراد-المستفيدين.xlsx");
}

export interface ParsedImport {
  rows: BeneficiaryImportRow[];
  unmatchedHeaders: string[];
  totalRows: number;
}

function toStr(v: unknown): string {
  if (v == null) return "";
  return String(v).trim();
}

export async function parseImportFile(file: File): Promise<ParsedImport> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    return { rows: [], unmatchedHeaders: [], totalRows: 0 };
  }
  const ws = wb.Sheets[sheetName];
  const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "", raw: false });

  // Detect headers present in the sheet that we do not recognize.
  const presentHeaders = records.length > 0 ? Object.keys(records[0]) : [];
  const unmatchedHeaders = presentHeaders
    .map((h) => h.trim())
    .filter((h) => h && !(h in IMPORT_HEADER_MAP));

  const rows: BeneficiaryImportRow[] = records.map((rec) => {
    const out: Partial<BeneficiaryImportRow> = {};
    for (const [rawHeader, value] of Object.entries(rec)) {
      const field = IMPORT_HEADER_MAP[rawHeader.trim()];
      if (!field) continue;
      if (field === "familyMembersCount") {
        const n = parseInt(toStr(value), 10);
        out.familyMembersCount = Number.isFinite(n) ? n : null;
      } else {
        const s = toStr(value);
        (out as Record<string, string | null>)[field] = s === "" ? null : s;
      }
    }
    return {
      fullName: out.fullName ?? "",
      nationalId: out.nationalId ?? "",
      phone: out.phone ?? "",
      dateOfBirth: out.dateOfBirth ?? null,
      gender: out.gender ?? null,
      socialStatus: out.socialStatus ?? null,
      familyMembersCount: out.familyMembersCount ?? null,
      spouseName: out.spouseName ?? null,
      spouseNationalId: out.spouseNationalId ?? null,
      spouseDateOfBirth: out.spouseDateOfBirth ?? null,
      spousePhone: out.spousePhone ?? null,
      residencyStatus: out.residencyStatus ?? null,
      originalArea: out.originalArea ?? null,
      originalAddress: out.originalAddress ?? null,
      currentNeighborhood: out.currentNeighborhood ?? null,
      housingType: out.housingType ?? null,
      propertyDamage: out.propertyDamage ?? null,
      notes: out.notes ?? null,
    };
  });

  // Drop fully empty rows (e.g. trailing blanks in the sheet).
  const nonEmpty = rows.filter((r) => r.fullName || r.nationalId || r.phone);

  return { rows: nonEmpty, unmatchedHeaders, totalRows: nonEmpty.length };
}
