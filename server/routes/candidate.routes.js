import express from "express";
import {
    getActiveExam,
    startExam,
    submitExam,
    logSecurityAlert
} from "../controllers/candidate.controller.js";
import { protect, restrictTo } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protect);
router.use(restrictTo('CANDIDATE'));

router.get('/active-exam', getActiveExam);
router.post('/exam/:id/start', startExam);
router.post('/exam/:id/submit', submitExam);
router.post('/exam/alert', logSecurityAlert);

export default router;
