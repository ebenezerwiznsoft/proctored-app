import express from "express";
import { getSettings, updateSettings } from "../controllers/settings.controller.js";
import { protect, restrictTo } from "../middlewares/auth.middleware.js";

import multer from "multer";
import path from "path";

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, `logo-${Date.now()}${path.extname(file.originalname)}`);
    }
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|svg/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (extname && mimetype) return cb(null, true);
        cb(new Error("Only images are allowed (jpeg, jpg, png, gif, svg)"));
    },
    limits: { fileSize: 2 * 1024 * 1024 } // 2MB limit
});

const router = express.Router();

// Public route to get settings (for login page)
router.get("/", getSettings);

// Admin and SuperUser only route to update settings
router.patch("/", protect, restrictTo('ADMIN', 'SUPERUSER'), upload.single('logoFile'), updateSettings);

export default router;
