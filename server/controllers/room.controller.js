import mongoose from "mongoose";
import Room from "../models/room.models.js";
import User from "../models/user.models.js";
import Registration from "../models/registration.models.js";
import SecurityAlert from "../models/securityAlert.models.js";
import Exam from "../models/exam.models.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";
import httpStatus from "../utils/httpStatus.js";
import auditLogger from "../utils/auditLogger.js";

/**
 * Returns the proctor's current active room only if it has at least one
 * exam that hasn't ended yet. Completed rooms are excluded automatically,
 * so proctors are free to be re-assigned after all their exams finish.
 */
const findActiveRoomForProctor = async (proctorId, excludeRoomId = null) => {
    const now = new Date();
    const pipeline = [
        {
            $match: {
                proctor: proctorId,
                isDeleted: { $ne: true },
                ...(excludeRoomId && { _id: { $ne: excludeRoomId } })
            }
        },
        {
            $lookup: {
                from: 'exams',
                localField: 'exams',
                foreignField: '_id',
                as: 'examDocs'
            }
        },
        {
            // A proctor is 'Available' ONLY if all their rooms are 'COMPLETED'.
            // They are considered 'Busy' (and thus matched here) if any room is:
            // 1. EMPTY (no exams yet)
            // 2. DRAFT (has exams with no dates)
            // 3. LIVE or SCHEDULED (has exams with endTime > now)
            $match: {
                $or: [
                    { exams: { $size: 0 } }, // EMPTY blocks reassignment
                    {
                        'examDocs': {
                            $elemMatch: {
                                $or: [
                                    { startTime: { $exists: false } },
                                    { startTime: null },
                                    { endTime: { $exists: false } },
                                    { endTime: null },
                                    { endTime: { $gt: now } }
                                ]
                            }
                        }
                    }
                ]
            }
        },
        { $limit: 1 }
    ];
    const results = await Room.aggregate(pipeline);
    return results[0] || null;
};


// Get all rooms with pagination and search
export const getAllRooms = catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 10, 1);
    const search = req.query.search?.trim() || '';
    const { proctorId, status } = req.query;

    const now = new Date();

    const pipeline = [
        {
            $match: {
                isDeleted: { $ne: true },
                ...(search && { name: { $regex: search, $options: 'i' } }),
                ...(proctorId && { proctor: new mongoose.Types.ObjectId(proctorId) })
            }
        },
        // Lookup exams to calculate status
        {
            $lookup: {
                from: 'exams',
                localField: 'exams',
                foreignField: '_id',
                as: 'examDocs'
            }
        },
        // Add dynamicStatus field
        {
            $addFields: {
                dynamicStatus: {
                    $cond: [
                        { $eq: ["$isActive", false] },
                        "INACTIVE",
                        {
                            $cond: [
                                { $eq: [{ $size: "$exams" }, 0] },
                                "EMPTY",
                                {
                                    $let: {
                                        vars: {
                                            hasLive: {
                                                $gt: [
                                                    {
                                                        $size: {
                                                            $filter: {
                                                                input: "$examDocs",
                                                                as: "e",
                                                                cond: {
                                                                    $and: [
                                                                        { $lte: ["$$e.startTime", now] },
                                                                        { $gte: ["$$e.endTime", now] }
                                                                    ]
                                                                }
                                                            }
                                                        }
                                                    },
                                                    0
                                                ]
                                            },
                                            hasUpcoming: {
                                                $gt: [
                                                    {
                                                        $size: {
                                                            $filter: {
                                                                input: "$examDocs",
                                                                as: "e",
                                                                cond: { $gt: ["$$e.startTime", now] }
                                                            }
                                                        }
                                                    },
                                                    0
                                                ]
                                            },
                                            hasDraft: {
                                                $gt: [
                                                    {
                                                        $size: {
                                                            $filter: {
                                                                input: "$examDocs",
                                                                as: "e",
                                                                cond: {
                                                                    $or: [
                                                                        { $eq: [{ $ifNull: ["$$e.startTime", null] }, null] },
                                                                        { $eq: [{ $ifNull: ["$$e.endTime", null] }, null] }
                                                                    ]
                                                                }
                                                            }
                                                        }
                                                    },
                                                    0
                                                ]
                                            }
                                        },
                                        in: {
                                            $switch: {
                                                branches: [
                                                    { case: "$$hasLive", then: "LIVE" },
                                                    { case: "$$hasUpcoming", then: "SCHEDULED" },
                                                    { case: "$$hasDraft", then: "DRAFT" }
                                                ],
                                                default: "COMPLETED"
                                            }
                                        }
                                    }
                                }
                            ]
                        }
                    ]
                }
            }
        }
    ];

    // Filter by calculated status if provided
    if (status) {
        pipeline.push({ $match: { dynamicStatus: status } });
    }

    // Sorting, Pagination & Final Lookups
    const [results] = await Room.aggregate([
        ...pipeline,
        {
            $facet: {
                metadata: [{ $count: "total" }],
                data: [
                    { $sort: { createdAt: -1 } },
                    { $skip: (page - 1) * limit },
                    { $limit: limit },
                    {
                        $lookup: {
                            from: 'users',
                            localField: 'proctor',
                            foreignField: '_id',
                            as: 'proctor'
                        }
                    },
                    { $unwind: { path: "$proctor", preserveNullAndEmptyArrays: true } },
                    {
                        $addFields: {
                            exams: "$examDocs"
                        }
                    },
                    {
                        $project: {
                            "proctor.password": 0,
                            "proctor.role": 0,
                            "proctor.__v": 0,
                            examDocs: 0
                        }
                    }
                ]
            }
        }
    ]);

    const rooms = results.data;
    const total = results.metadata[0]?.total || 0;

    return res.status(httpStatus.SUCCESS).json({
        data: rooms,
        total,
        page,
        totalPages: Math.ceil(total / limit)
    });
});

// Create a new room
export const createRoom = catchAsync(async (req, res, next) => {
    const { name, proctorId, examIds } = req.body;

    if (!name || !proctorId) {
        return next(new AppError("Name and Proctor ID are required!", httpStatus.BAD_REQUEST));
    }

    // Check for duplicate name among non-deleted rooms
    const existingName = await Room.findOne({ name: name.trim(), isDeleted: false });
    if (existingName) {
        return next(new AppError(`A room with the name "${name}" already exists and is active.`, httpStatus.BAD_REQUEST));
    }

    // Verify proctor exists and has correct role if provided
    if (proctorId) {
        const proctor = await User.findOne({ _id: proctorId, role: 'PROCTOR', isDeleted: { $ne: true } });
        if (!proctor) {
            return next(new AppError("Invalid Proctor selected!", httpStatus.BAD_REQUEST));
        }

        // Check if proctor is already assigned to a room with live/upcoming exams
        const existingRoom = await findActiveRoomForProctor(proctor._id);
        if (existingRoom) {
            return next(new AppError(`Proctor is already assigned to an active room: ${existingRoom.name}`, httpStatus.BAD_REQUEST));
        }
    }

    const room = await Room.create({
        name,
        proctor: proctorId || null,
        exams: examIds || []
    });

    await auditLogger({
        action: 'CREATE',
        performedBy: req.user._id,
        targetType: 'Room',
        targetId: room._id,
        details: { name, proctorId },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json(room);
});

// Update a room
export const updateRoom = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { name, proctorId, examIds } = req.body;

    const room = await Room.findOne({ _id: id, isDeleted: { $ne: true } });
    if (!room) {
        return next(new AppError("Room not found!", httpStatus.NOT_FOUND));
    }

    if (proctorId) {
        const proctor = await User.findOne({ _id: proctorId, role: 'PROCTOR', isDeleted: { $ne: true } });
        if (!proctor) {
            return next(new AppError("Invalid Proctor selected!", httpStatus.BAD_REQUEST));
        }

        // Check if the NEW proctor is already assigned to a room with live/upcoming exams
        const existingRoom = await findActiveRoomForProctor(proctor._id, id);
        if (existingRoom) {
            return next(new AppError(`Selected proctor is already assigned to another active room: ${existingRoom.name}`, httpStatus.BAD_REQUEST));
        }

        room.proctor = proctorId;
    } else if (proctorId === null || proctorId === '') {
        // Explicitly allow unassigning
        room.proctor = null;
    }

    if (name) {
        // Check if another active room already has this name
        const existingName = await Room.findOne({
            name: name.trim(),
            isDeleted: false,
            _id: { $ne: id }
        });
        if (existingName) {
            return next(new AppError(`Another active room already uses the name "${name}".`, httpStatus.BAD_REQUEST));
        }
        room.name = name;
    }
    if (examIds) room.exams = examIds;

    await room.save();

    await auditLogger({
        action: 'UPDATE',
        performedBy: req.user._id,
        targetType: 'Room',
        targetId: room._id,
        details: { name, proctorId, examIds },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json(room);
});

// Delete a room (soft delete)
export const deleteRoom = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const room = await Room.findOne({ _id: id, isDeleted: { $ne: true } });
    if (!room) {
        return next(new AppError("Room not found!", httpStatus.NOT_FOUND));
    }

    room.isDeleted = true;
    await room.save();

    await auditLogger({
        action: 'DELETE',
        performedBy: req.user._id,
        targetType: 'Room',
        targetId: id,
        details: { name: room.name },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({ message: "Room deleted successfully" });
});

// Get session report for a completed room (Admin)
export const getRoomReport = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const room = await Room.findOne({ _id: id, isDeleted: { $ne: true } })
        .populate('proctor', 'firstName lastName email')
        .populate('exams', 'title startTime endTime');

    if (!room) {
        return next(new AppError("Room not found!", httpStatus.NOT_FOUND));
    }

    const examIds = room.exams.map(e => e._id);

    const [registrations, alerts] = await Promise.all([
        Registration.find({ exam: { $in: examIds } })
            .populate('candidate', 'firstName lastName email')
            .populate('exam', 'title')
            .sort({ createdAt: -1 }),
        SecurityAlert.find({ exam: { $in: examIds } })
            .populate('candidate', 'firstName lastName email')
            .sort({ timestamp: -1 })
            .limit(100)
    ]);

    const now = new Date();
    const allExamsFinished = room.exams.every(exam => now > new Date(exam.endTime));

    const totalCandidates = registrations.length;
    const totalCompleted = registrations.filter(r => r.status === 'COMPLETED').length;
    const totalFlagged = registrations.filter(r => r.isFlagged).length;
    const highSeverityAlerts = alerts.filter(a => ['HIGH', 'CRITICAL'].includes(a.severity)).length;

    return res.status(httpStatus.SUCCESS).json({
        room: room.toObject(),
        candidates: registrations,
        alerts,
        sessionStatus: allExamsFinished ? 'COMPLETED' : 'LIVE',
        stats: {
            totalCandidates,
            totalCompleted,
            totalFlagged,
            highSeverityAlerts,
            completionRate: totalCandidates > 0 ? Math.round((totalCompleted / totalCandidates) * 100) : 0
        }
    });
});

