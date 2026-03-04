import express from "express";
import { protect, restrictTo } from "../middlewares/auth.middleware.js";
import User from "../models/user.models.js";
import AuditLog from "../models/auditLog.models.js";
import Course from "../models/course.models.js";
import Exam from "../models/exam.models.js";
import Registration from "../models/registration.models.js";
import SecurityAlert from "../models/securityAlert.models.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";
import httpStatus from "../utils/httpStatus.js";
import bcrypt from "bcrypt";
import auditLogger from "../utils/auditLogger.js";

const router = express.Router();

router.use(protect);
router.use(restrictTo('SUPERUSER'));

// GET global system stats for dashboard
router.get('/dashboard-stats', catchAsync(async (req, res, next) => {
    const [
        totalUsers,
        adminCount,
        proctorCount,
        candidateCount,
        totalCourses,
        totalExams,
        totalRegistrations,
        completedExams,
        totalAlerts,
        recentLogs
    ] = await Promise.all([
        User.countDocuments({ isDeleted: { $ne: true } }),
        User.countDocuments({ role: 'ADMIN', isDeleted: { $ne: true } }),
        User.countDocuments({ role: 'PROCTOR', isDeleted: { $ne: true } }),
        User.countDocuments({ role: 'CANDIDATE', isDeleted: { $ne: true } }),
        Course.countDocuments({ isDeleted: { $ne: true } }),
        Exam.countDocuments({ isDeleted: { $ne: true } }),
        Registration.countDocuments({}),
        Registration.countDocuments({ status: 'COMPLETED' }),
        SecurityAlert.countDocuments({}),
        AuditLog.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .populate('performedBy', 'firstName lastName email role')
    ]);

    return res.status(httpStatus.SUCCESS).json({
        users: { total: totalUsers, admin: adminCount, proctor: proctorCount, candidate: candidateCount },
        exams: { total: totalExams, registrations: totalRegistrations, completed: completedExams },
        courses: { total: totalCourses },
        security: { alerts: totalAlerts },
        recentActivity: recentLogs
    });
}));

// GET audit logs (global — all admins/proctors/candidates)
router.get('/audit-logs', catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 15, 1);
    const { action, targetType, search } = req.query;

    const filter = {};
    if (action) filter.action = action;
    if (targetType) filter.targetType = targetType;

    // If search text, match against performedBy user fields via a lookup
    let logs, total;

    if (search?.trim()) {
        // First find matching users
        const matchingUsers = await User.find({
            $or: [
                { firstName: { $regex: search.trim(), $options: 'i' } },
                { lastName: { $regex: search.trim(), $options: 'i' } },
                { email: { $regex: search.trim(), $options: 'i' } },
            ]
        }).select('_id');

        filter.performedBy = { $in: matchingUsers.map(u => u._id) };
    }

    [logs, total] = await Promise.all([
        AuditLog.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('performedBy', 'firstName lastName email role'),
        AuditLog.countDocuments(filter),
    ]);

    return res.status(httpStatus.SUCCESS).json({
        data: logs,
        total,
        page,
        totalPages: Math.ceil(total / limit),
    });
}));

// GET all users (excluding SUPERUSER accounts)
router.get('/users', catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 15, 1);
    const search = req.query.search?.trim() || '';
    const { role, status } = req.query;

    const filter = {
        isDeleted: { $ne: true },
        role: { $ne: 'SUPERUSER' }
    };

    if (search) {
        filter.$or = [
            { firstName: { $regex: search, $options: 'i' } },
            { lastName: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } }
        ];
    }

    if (role && ['ADMIN', 'PROCTOR', 'CANDIDATE'].includes(role)) {
        filter.role = role;
    }

    if (status === 'active') {
        filter.isActive = { $ne: false };
    } else if (status === 'inactive') {
        filter.isActive = false;
    }

    const baseFilter = { isDeleted: { $ne: true }, role: { $ne: 'SUPERUSER' } };

    const [users, total, adminCount, proctorCount, candidateCount] = await Promise.all([
        User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).select('-password'),
        User.countDocuments(filter),
        User.countDocuments({ ...baseFilter, role: 'ADMIN' }),
        User.countDocuments({ ...baseFilter, role: 'PROCTOR' }),
        User.countDocuments({ ...baseFilter, role: 'CANDIDATE' }),
    ]);

    return res.status(httpStatus.SUCCESS).json({
        data: users,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        roleCounts: { admin: adminCount, proctor: proctorCount, candidate: candidateCount }
    });
}));

// POST create a new user
router.post('/users', catchAsync(async (req, res, next) => {
    let { firstName, lastName, email, dob, role } = req.body;

    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !dob?.trim() || !role) {
        return next(new AppError('All fields are required.', httpStatus.BAD_REQUEST));
    }

    const allowedRoles = ['ADMIN', 'PROCTOR', 'CANDIDATE'];
    if (!allowedRoles.includes(role)) {
        return next(new AppError('Invalid role selected.', httpStatus.BAD_REQUEST));
    }

    email = email.trim().toLowerCase();

    const existing = await User.findOne({ email });
    if (existing) {
        return next(new AppError('A user with this email address already exists.', httpStatus.BAD_REQUEST));
    }

    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) {
        return next(new AppError('Invalid date of birth.', httpStatus.BAD_REQUEST));
    }

    const birthYear = birthDate.getFullYear();
    const generatedPassword = `${firstName.trim().toLowerCase().replace(/\s+/g, '')}${birthYear}`;

    const user = await User.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email,
        password: generatedPassword,
        dob: birthDate,
        role
    });

    // Log the creation
    await auditLogger({
        action: 'CREATE',
        performedBy: req.user._id,
        targetType: 'User',
        targetId: user._id,
        details: {
            email: user.email,
            role: user.role,
            reason: 'Manual creation by Superuser'
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
    });

    const userObj = user.toObject();
    delete userObj.password;

    return res.status(httpStatus.CREATED).json({ data: userObj, generatedPassword });
}));

// PATCH update a user
router.patch('/users/:id', catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { firstName, lastName, dob, role, isActive } = req.body;

    // Email is specifically excluded from being updated via this route
    const user = await User.findById(id);
    if (!user) {
        return next(new AppError('User not found.', httpStatus.NOT_FOUND));
    }

    if (user.role === 'SUPERUSER') {
        return next(new AppError('Cannot edit superuser accounts via this endpoint.', httpStatus.FORBIDDEN));
    }

    // Capture changes for audit log
    const changes = {};
    if (firstName?.trim() && firstName.trim() !== user.firstName) {
        changes.firstName = { old: user.firstName, new: firstName.trim() };
        user.firstName = firstName.trim();
    }
    if (lastName?.trim() && lastName.trim() !== user.lastName) {
        changes.lastName = { old: user.lastName, new: lastName.trim() };
        user.lastName = lastName.trim();
    }
    if (dob?.trim()) {
        const birthDate = new Date(dob);
        if (!isNaN(birthDate.getTime()) && birthDate.getTime() !== user.dob?.getTime()) {
            changes.dob = { old: user.dob, new: birthDate };
            user.dob = birthDate;
        }
    }
    if (role && ['ADMIN', 'PROCTOR', 'CANDIDATE'].includes(role) && role !== user.role) {
        changes.role = { old: user.role, new: role };
        user.role = role;
    }
    if (typeof isActive === 'boolean' && isActive !== user.isActive) {
        changes.isActive = { old: user.isActive, new: isActive };
        user.isActive = isActive;
    }

    await user.save();

    // Log the update if changes were made
    if (Object.keys(changes).length > 0) {
        await auditLogger({
            action: 'UPDATE',
            performedBy: req.user._id,
            targetType: 'User',
            targetId: user._id,
            details: {
                email: user.email,
                changes,
                reason: 'Modified by Superuser'
            },
            ipAddress: req.ip,
            userAgent: req.headers['user-agent']
        });
    }

    const updatedUser = await User.findById(id).select('-password');

    return res.status(httpStatus.SUCCESS).json({
        success: true,
        message: 'User updated successfully',
        data: updatedUser
    });
}));

export default router;

