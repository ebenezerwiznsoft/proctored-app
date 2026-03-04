import express from "express";
const router = express.Router();
import authController from "../controllers/auth.controller.js";
import httpStatus from "../utils/httpStatus.js";


router.post("/login", async (req, res) => {
    try {
        const response = await authController.login(req, res);
        res.status(httpStatus.SUCCESS).json(response);
    } catch (err) {
        res.status(httpStatus.BAD_REQUEST).json({ message: err.message });
    }
});

router.post("/register", async (req, res) => {
    try {
        const response = await authController.register(req, res);
        res.status(httpStatus.SUCCESS).json(response);
    } catch (err) {
        res.status(httpStatus.BAD_REQUEST).json({ message: err.message });
    }
});

router.post("/refresh", async (req, res) => {
    try {
        const response = await authController.refresh(req, res);
        res.status(httpStatus.SUCCESS).json(response);
    } catch (err) {
        res.status(httpStatus.BAD_REQUEST).json({ message: err.message });
    }
});

import { protect } from "../middlewares/auth.middleware.js";

router.patch("/theme", protect, async (req, res) => {
    try {
        // Pass req.user._id to req.userId if that's what controller expects, 
        // or update controller to use req.user._id
        req.userId = req.user._id;
        const response = await authController.updateTheme(req, res);
        res.status(httpStatus.SUCCESS).json(response);
    } catch (err) {
        res.status(httpStatus.BAD_REQUEST).json({ message: err.message });
    }
});

export default router;

