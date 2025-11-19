import express, { Router } from 'express';
import { handlePaidReport, sendVinReport } from '../controllers/email.controller';
const router: Router = express.Router();

router.post('/send-vin-report', sendVinReport);
router.post("/report/paid", handlePaidReport);
export default router;