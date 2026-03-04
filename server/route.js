import express from "express";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import proctorRoutes from "./routes/proctor.routes.js";
import candidateRoutes from "./routes/candidate.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import superUserRoutes from "./routes/superuser.routes.js";

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/proctor', proctorRoutes);
router.use('/candidate', candidateRoutes);
router.use('/settings', settingsRoutes);
router.use('/superuser', superUserRoutes);
export default router;
