import { Router } from "express";
import { db, beneficiariesTable, branchesTable, assistancesTable, complaintsTable, assistanceTypesTable } from "@workspace/db";
import { count, sql, eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router = Router();

router.get("/reports/dashboard", requireAuth, async (req, res): Promise<void> => {
  const [totalBeneficiariesRow] = await db.select({ cnt: count() }).from(beneficiariesTable);
  const [totalBranchesRow] = await db.select({ cnt: count() }).from(branchesTable);
  const [totalAssistancesRow] = await db.select({ cnt: count() }).from(assistancesTable);
  const [totalComplaintsRow] = await db.select({ cnt: count() }).from(complaintsTable);
  const [pendingRow] = await db.select({ cnt: count() }).from(beneficiariesTable).where(eq(beneficiariesTable.status, "pending"));
  const [activeRow] = await db.select({ cnt: count() }).from(beneficiariesTable).where(eq(beneficiariesTable.status, "active"));
  const [newComplaintsRow] = await db.select({ cnt: count() }).from(complaintsTable).where(eq(complaintsTable.status, "new"));

  // Recent assistances in last 30 days
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split("T")[0];
  const [recentAssistancesRow] = await db
    .select({ cnt: count() })
    .from(assistancesTable)
    .where(sql`${assistancesTable.date} >= ${thirtyDaysAgoStr}`);

  res.json({
    totalBeneficiaries: Number(totalBeneficiariesRow?.cnt ?? 0),
    totalBranches: Number(totalBranchesRow?.cnt ?? 0),
    totalAssistances: Number(totalAssistancesRow?.cnt ?? 0),
    totalComplaints: Number(totalComplaintsRow?.cnt ?? 0),
    pendingFiles: Number(pendingRow?.cnt ?? 0),
    activeFiles: Number(activeRow?.cnt ?? 0),
    newComplaintsCount: Number(newComplaintsRow?.cnt ?? 0),
    recentAssistances: Number(recentAssistancesRow?.cnt ?? 0),
  });
});

router.get("/reports/branch-stats", requireAuth, async (req, res): Promise<void> => {
  const branches = await db.select().from(branchesTable).orderBy(branchesTable.id);

  const beneficiaryCounts = await db
    .select({ branchId: beneficiariesTable.branchId, cnt: count() })
    .from(beneficiariesTable)
    .groupBy(beneficiariesTable.branchId);

  const pendingCounts = await db
    .select({ branchId: beneficiariesTable.branchId, cnt: count() })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.status, "pending"))
    .groupBy(beneficiariesTable.branchId);

  const activeCounts = await db
    .select({ branchId: beneficiariesTable.branchId, cnt: count() })
    .from(beneficiariesTable)
    .where(eq(beneficiariesTable.status, "active"))
    .groupBy(beneficiariesTable.branchId);

  const countMap = new Map(beneficiaryCounts.map((c) => [c.branchId, Number(c.cnt)]));
  const pendingMap = new Map(pendingCounts.map((c) => [c.branchId, Number(c.cnt)]));
  const activeMap = new Map(activeCounts.map((c) => [c.branchId, Number(c.cnt)]));

  res.json(
    branches.map((b) => ({
      branchId: b.id,
      branchName: b.name,
      count: countMap.get(b.id) ?? 0,
      pendingCount: pendingMap.get(b.id) ?? 0,
      activeCount: activeMap.get(b.id) ?? 0,
    }))
  );
});

router.get("/reports/social-stats", requireAuth, async (req, res): Promise<void> => {
  const rows = await db
    .select({ socialStatus: beneficiariesTable.socialStatus, cnt: count() })
    .from(beneficiariesTable)
    .groupBy(beneficiariesTable.socialStatus);

  res.json(
    rows.map((r) => ({
      socialStatus: r.socialStatus ?? "غير محدد",
      count: Number(r.cnt),
    }))
  );
});

router.get("/reports/assistance-stats", requireAuth, async (req, res): Promise<void> => {
  const rows = await db
    .select({ typeName: assistanceTypesTable.name, cnt: count() })
    .from(assistancesTable)
    .innerJoin(assistanceTypesTable, eq(assistancesTable.typeId, assistanceTypesTable.id))
    .groupBy(assistanceTypesTable.name)
    .orderBy(sql`count(*) desc`);

  res.json(
    rows.map((r) => ({
      typeName: r.typeName,
      count: Number(r.cnt),
    }))
  );
});

export default router;
