import { Router } from "express";
import { db, notesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { ListNotesQueryParams, CreateNoteBody } from "@workspace/api-zod";

const router = Router();

router.get("/notes", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListNotesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const rows = await db
    .select({
      id: notesTable.id,
      beneficiaryId: notesTable.beneficiaryId,
      content: notesTable.content,
      authorId: notesTable.authorId,
      createdAt: notesTable.createdAt,
      authorName: usersTable.name,
    })
    .from(notesTable)
    .leftJoin(usersTable, eq(notesTable.authorId, usersTable.id))
    .where(eq(notesTable.beneficiaryId, parsed.data.beneficiaryId))
    .orderBy(notesTable.createdAt);

  res.json(
    rows.map((r) => ({
      id: r.id,
      beneficiaryId: r.beneficiaryId,
      content: r.content,
      authorName: r.authorName ?? null,
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.post("/notes", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateNoteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as any).user;
  const [note] = await db
    .insert(notesTable)
    .values({ ...parsed.data, authorId: user.id })
    .returning();

  const authors = await db.select().from(usersTable).where(eq(usersTable.id, note.authorId!)).limit(1);

  res.status(201).json({
    id: note.id,
    beneficiaryId: note.beneficiaryId,
    content: note.content,
    authorName: authors[0]?.name ?? null,
    createdAt: note.createdAt.toISOString(),
  });
});

export default router;
