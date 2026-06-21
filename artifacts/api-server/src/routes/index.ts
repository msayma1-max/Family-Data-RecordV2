import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import branchesRouter from "./branches";
import usersRouter from "./users";
import beneficiariesRouter from "./beneficiaries";
import assistancesRouter from "./assistances";
import complaintsRouter from "./complaints";
import notesRouter from "./notes";
import familyMembersRouter from "./family_members";
import paymentAccountsRouter from "./payment_accounts";
import reportsRouter from "./reports";
import transferRequestsRouter from "./transfer_requests";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(branchesRouter);
router.use(usersRouter);
router.use(beneficiariesRouter);
router.use(assistancesRouter);
router.use(complaintsRouter);
router.use(notesRouter);
router.use(familyMembersRouter);
router.use(paymentAccountsRouter);
router.use(reportsRouter);
router.use(transferRequestsRouter);

export default router;
