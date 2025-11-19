import express from 'express';
import { getReportDetails, getUserReportsByEmail } from '../controllers/report.controller';
const router = express.Router();

router.get('/:email', getUserReportsByEmail); 
router.get('/details/:reportId', getReportDetails);
export default router;