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

export default router;

