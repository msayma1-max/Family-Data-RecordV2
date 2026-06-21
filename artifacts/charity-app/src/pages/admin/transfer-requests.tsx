import { useState } from "react";
import { useListTransferRequests, useUpdateTransferRequest, getListTransferRequestsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Check, X, ArrowLeftRight } from "lucide-react";

const STATUS_FILTERS = [
  { value: "pending", label: "قيد الانتظار" },
  { value: "approved", label: "مقبولة" },
  { value: "rejected", label: "مرفوضة" },
] as const;

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending: { label: "قيد الانتظار", className: "bg-amber-100 text-amber-800" },
  approved: { label: "مقبول", className: "bg-green-100 text-green-800" },
  rejected: { label: "مرفوض", className: "bg-red-100 text-red-800" },
};

function formatDate(value?: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
}

export default function AdminTransferRequests() {
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const { data, isLoading } = useListTransferRequests({ status });
  const queryClient = useQueryClient();
  const updateMutation = useUpdateTransferRequest();
  const { toast } = useToast();

  const requests = data || [];

  const handleResolve = async (id: number, newStatus: "approved" | "rejected") => {
    try {
      await updateMutation.mutateAsync({ id, data: { status: newStatus } });
      queryClient.invalidateQueries({ queryKey: getListTransferRequestsQueryKey() });
      toast({ title: newStatus === "approved" ? "تمت الموافقة على طلب النقل" : "تم رفض طلب النقل" });
    } catch (e: any) {
      toast({ title: "تعذر تنفيذ العملية", description: e?.data?.error || "حدث خطأ", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <ArrowLeftRight className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">طلبات نقل المستفيدين</h1>
      </div>

      <div className="flex gap-2">
        {STATUS_FILTERS.map((f) => (
          <Button
            key={f.value}
            variant={status === f.value ? "default" : "outline"}
            size="sm"
            onClick={() => setStatus(f.value)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-gray-500 py-8 text-center">جاري التحميل...</p>
      ) : requests.length === 0 ? (
        <p className="text-gray-500 py-8 text-center">لا توجد طلبات</p>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => {
            const badge = STATUS_BADGE[r.status] || STATUS_BADGE.pending;
            return (
              <Card key={r.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">
                      {r.beneficiaryName || "مستفيد"}
                      {r.fileNumber ? <span className="text-sm font-normal text-gray-500 mr-2">({r.fileNumber})</span> : null}
                    </CardTitle>
                    <Badge className={badge.className}>{badge.label}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium text-gray-700">{r.fromBranchName || "غير محدد"}</span>
                    <ArrowLeftRight className="h-4 w-4 text-gray-400" />
                    <span className="font-medium text-primary">{r.toBranchName || "غير محدد"}</span>
                  </div>
                  {r.reason ? (
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">السبب: </span>{r.reason}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-500">
                    <span>مقدّم الطلب: {r.requestedByName || "-"}</span>
                    <span>تاريخ الطلب: {formatDate(r.createdAt)}</span>
                    {r.resolvedAt ? <span>تاريخ المعالجة: {formatDate(r.resolvedAt)}</span> : null}
                  </div>
                  {r.status === "pending" ? (
                    <div className="flex gap-2 pt-1">
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleResolve(r.id, "approved")}
                        disabled={updateMutation.isPending}
                      >
                        <Check className="h-4 w-4 ml-1" /> موافقة
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleResolve(r.id, "rejected")}
                        disabled={updateMutation.isPending}
                      >
                        <X className="h-4 w-4 ml-1" /> رفض
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
