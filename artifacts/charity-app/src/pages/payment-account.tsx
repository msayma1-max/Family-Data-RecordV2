import { useState } from "react";
import { useCreatePaymentAccount } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ArrowRight, CheckCircle2, Wallet } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

type AccountType = "bank" | "paypal" | "jawwal_pay";
type BankIdentifier = "mobile" | "iban";

const accountTypeLabels: Record<AccountType, string> = {
  bank: "بنك",
  paypal: "محفظة باي بال",
  jawwal_pay: "محفظة جوال بي",
};

export default function PaymentAccount() {
  const { toast } = useToast();
  const [nationalId, setNationalId] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("bank");
  const [bankIdentifierType, setBankIdentifierType] = useState<BankIdentifier>("mobile");
  const [accountValue, setAccountValue] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const createAccount = useCreatePaymentAccount();

  const valueLabel = (() => {
    if (accountType === "bank") {
      return bankIdentifierType === "mobile" ? "رقم الجوال" : "رقم الآيبان (IBAN)";
    }
    if (accountType === "paypal") return "البريد الإلكتروني أو رقم الجوال لحساب باي بال";
    return "رقم الجوال لمحفظة جوال بي";
  })();

  const valuePlaceholder = (() => {
    if (accountType === "bank") {
      return bankIdentifierType === "mobile" ? "أدخل رقم الجوال" : "PS00 0000 0000 0000 0000 0000 00";
    }
    if (accountType === "paypal") return "أدخل البريد الإلكتروني أو رقم الجوال";
    return "أدخل رقم الجوال";
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nationalId.trim()) {
      toast({ title: "خطأ", description: "يرجى إدخال رقم الهوية", variant: "destructive" });
      return;
    }
    if (!accountValue.trim()) {
      toast({ title: "خطأ", description: "يرجى إدخال بيانات الحساب", variant: "destructive" });
      return;
    }

    try {
      await createAccount.mutateAsync({
        data: {
          nationalId: nationalId.trim(),
          accountType,
          bankIdentifierType: accountType === "bank" ? bankIdentifierType : null,
          accountValue: accountValue.trim(),
        },
      });
      setSubmitted(true);
      toast({ title: "تم الحفظ", description: "تم إضافة الحساب بنجاح" });
    } catch (err: any) {
      const status = err?.response?.status ?? err?.status;
      toast({
        title: "خطأ",
        description:
          status === 404
            ? "لم يتم العثور على ملف بهذا الرقم. يرجى التأكد من رقم الهوية أو تسجيل ملف جديد."
            : "تعذر إضافة الحساب. يرجى المحاولة مرة أخرى.",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setNationalId("");
    setAccountType("bank");
    setBankIdentifierType("mobile");
    setAccountValue("");
  };

  return (
    <div className="min-h-screen bg-gray-50 rtl p-4 md:p-8" dir="rtl">
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowRight className="ml-2 h-4 w-4" />
              العودة للرئيسية
            </Button>
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">إضافة حساب لاستلام المساعدات</h1>
          <p className="text-gray-500 mt-2">أضف حساب بنكي أو محفظة إلكترونية لاستلام المساعدات المالية</p>
        </div>

        {submitted ? (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="pt-8 pb-8 text-center space-y-4">
              <CheckCircle2 className="h-14 w-14 text-green-600 mx-auto" />
              <h2 className="text-xl font-semibold text-green-800">تم إضافة الحساب بنجاح</h2>
              <p className="text-green-700">تم حفظ بيانات حسابك وسيتم استخدامها لاستلام المساعدات.</p>
              <div className="flex gap-3 justify-center pt-2">
                <Button onClick={resetForm}>إضافة حساب آخر</Button>
                <Link href="/">
                  <Button variant="outline">العودة للرئيسية</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                بيانات الحساب
              </CardTitle>
              <CardDescription>أدخل رقم هويتك ثم اختر نوع الحساب وأدخل بياناته</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="nationalId">
                    رقم الهوية <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="nationalId"
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    placeholder="أدخل رقم الهوية المكون من 9 أرقام"
                    dir="ltr"
                    className="text-right"
                  />
                </div>

                <div className="space-y-3">
                  <Label>
                    نوع الحساب <span className="text-red-500">*</span>
                  </Label>
                  <RadioGroup
                    value={accountType}
                    onValueChange={(v) => {
                      setAccountType(v as AccountType);
                      setAccountValue("");
                    }}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    {(Object.keys(accountTypeLabels) as AccountType[]).map((type) => (
                      <Label
                        key={type}
                        htmlFor={`type-${type}`}
                        className={`flex items-center gap-2 rounded-md border p-3 cursor-pointer transition-colors ${
                          accountType === type ? "border-primary bg-primary/5" : "border-gray-200"
                        }`}
                      >
                        <RadioGroupItem value={type} id={`type-${type}`} />
                        <span>{accountTypeLabels[type]}</span>
                      </Label>
                    ))}
                  </RadioGroup>
                </div>

                {accountType === "bank" && (
                  <div className="space-y-3">
                    <Label>
                      طريقة استلام الحوالة البنكية <span className="text-red-500">*</span>
                    </Label>
                    <RadioGroup
                      value={bankIdentifierType}
                      onValueChange={(v) => {
                        setBankIdentifierType(v as BankIdentifier);
                        setAccountValue("");
                      }}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                    >
                      <Label
                        htmlFor="bank-mobile"
                        className={`flex items-center gap-2 rounded-md border p-3 cursor-pointer transition-colors ${
                          bankIdentifierType === "mobile" ? "border-primary bg-primary/5" : "border-gray-200"
                        }`}
                      >
                        <RadioGroupItem value="mobile" id="bank-mobile" />
                        <span>رقم الجوال</span>
                      </Label>
                      <Label
                        htmlFor="bank-iban"
                        className={`flex items-center gap-2 rounded-md border p-3 cursor-pointer transition-colors ${
                          bankIdentifierType === "iban" ? "border-primary bg-primary/5" : "border-gray-200"
                        }`}
                      >
                        <RadioGroupItem value="iban" id="bank-iban" />
                        <span>رقم الآيبان (IBAN)</span>
                      </Label>
                    </RadioGroup>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="accountValue">
                    {valueLabel} <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="accountValue"
                    value={accountValue}
                    onChange={(e) => setAccountValue(e.target.value)}
                    placeholder={valuePlaceholder}
                    dir={accountType === "bank" && bankIdentifierType === "iban" ? "ltr" : "rtl"}
                    className={accountType === "bank" && bankIdentifierType === "iban" ? "text-right" : ""}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={createAccount.isPending}>
                  {createAccount.isPending ? "جاري الحفظ..." : "حفظ الحساب"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
