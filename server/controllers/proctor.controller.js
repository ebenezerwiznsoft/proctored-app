import Room from "../models/room.models.js";
import Exam from "../models/exam.models.js";
import Registration from "../models/registration.models.js";
import SecurityAlert from "../models/securityAlert.models.js";
import catchAsync from "../utils/catchAsync.js";
import AppError from "../utils/appError.js";
import httpStatus from "../utils/httpStatus.js";

// Get rooms assigned to the logged-in proctor
export const getMyRooms = catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 10, 1);

    const filter = {
        proctor: req.user._id,
        isDeleted: { $ne: true },
        isActive: true
    };

    const [rooms, total] = await Promise.all([
        Room.find(filter)
            .populate('exams', 'title startTime endTime duration requireWebcam requireScreenShare requireMic browserLock')
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit),
        Room.countDocuments(filter)
    ]);

    return res.status(httpStatus.SUCCESS).json({
        data: rooms,
        total,
        page,
        totalPages: Math.ceil(total / limit)
    });
});

// Get completed rooms for the logged-in proctor (all exams have ended)
export const getMyCompletedRooms = catchAsync(async (req, res, next) => {
    const now = new Date();

    // Use aggregation to find rooms assigned to this proctor that have
    // at least one exam, but ALL exams have ended already
    const completedRooms = await Room.aggregate([
        {
            $match: {
                proctor: req.user._id,
                isDeleted: { $ne: true }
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
            // Must have at least one exam AND all exams must be past their endTime
            $match: {
                'examDocs.0': { $exists: true },
                'examDocs': {
                    $not: { $elemMatch: { endTime: { $gt: now } } }
                }
            }
        },
        { $sort: { createdAt: -1 } }
    ]);

    // Populate proctor field (aggregation doesn't auto-populate)
    const populated = await Room.populate(completedRooms, [
        { path: 'proctor', select: 'firstName lastName email' },
        { path: 'exams', select: 'title startTime endTime duration' }
    ]);

    return res.status(httpStatus.SUCCESS).json({
        data: populated,
        total: populated.length
    });
});

// Get live stats for the proctor's rooms
export const getProctorStats = catchAsync(async (req, res, next) => {
    const now = new Date();
    const rooms = await Room.find({ proctor: req.user._id, isDeleted: { $ne: true } });

    // Collect all exam IDs from these rooms
    const allExamIds = rooms.reduce((acc, room) => [...acc, ...room.exams], []);

    // Filter for exams that are STILL LIVE (current time < endTime)
    const activeExams = await Exam.find({
        _id: { $in: allExamIds },
        endTime: { $gt: now },
        isDeleted: { $ne: true }
    }).select('_id');

    const activeExamIds = activeExams.map(e => e._id);

    // Count active students (status 'STARTED') across those live exams only
    const activeStudentsCount = await Registration.countDocuments({
        exam: { $in: activeExamIds },
        status: 'STARTED'
    });

    // Count unresolved flags for active exams
    const unresolvedFlagsCount = await SecurityAlert.countDocuments({
        exam: { $in: activeExamIds },
        isResolved: false
    });

    return res.status(httpStatus.SUCCESS).json({
        activeStudents: activeStudentsCount,
        flags: unresolvedFlagsCount,
        roomsCount: rooms.length
    });
});

// Get specific room details for proctor
export const getRoomDetails = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const room = await Room.findOne({
        _id: id,
        proctor: req.user._id,
        isDeleted: { $ne: true }
    }).populate('exams', 'title startTime endTime duration requireWebcam requireScreenShare requireMic browserLock');

    if (!room) {
        return next(new AppError("Room not found or access denied!", httpStatus.NOT_FOUND));
    }

    // Fetch all registrations (candidates) and security alerts for the exams assigned to this room
    const examIds = room.exams.map(e => e._id);
    const [registrations, alerts] = await Promise.all([
        Registration.find({ exam: { $in: examIds } })
            .populate('candidate', 'firstName lastName email')
            .populate('exam', 'title requireWebcam requireScreenShare requireMic browserLock')
            .sort({ createdAt: -1 }),
        SecurityAlert.find({ exam: { $in: examIds }, isResolved: false })
            .populate('candidate', 'firstName lastName email')
            .sort({ timestamp: -1 })
            .limit(50)
    ]);

    const roomObj = room.toObject();
    roomObj.candidates = registrations;
    roomObj.alerts = alerts;

    // Calculate session status and analytics
    const now = new Date();
    const allExamsFinished = room.exams.every(exam => now > new Date(exam.endTime));

    roomObj.sessionStatus = allExamsFinished ? 'COMPLETED' : 'LIVE';

    if (roomObj.sessionStatus === 'COMPLETED') {
        const totalCandidates = registrations.length;
        const totalCompleted = registrations.filter(r => r.status === 'COMPLETED').length;
        const totalFlagged = registrations.filter(r => r.isFlagged).length;
        const highSeverityAlerts = alerts.filter(a => ['HIGH', 'CRITICAL'].includes(a.severity)).length;

        roomObj.stats = {
            totalCandidates,
            totalCompleted,
            totalFlagged,
            highSeverityAlerts,
            completionRate: totalCandidates > 0 ? Math.round((totalCompleted / totalCandidates) * 100) : 0
        };
    }

    return res.status(httpStatus.SUCCESS).json(roomObj);
});

// Flag a candidate's session for review
export const flagCandidate = catchAsync(async (req, res, next) => {
    const { registrationId } = req.params;

    const registration = await Registration.findById(registrationId);
    if (!registration) {
        return next(new AppError("Registration not found!", httpStatus.NOT_FOUND));
    }

    registration.isFlagged = !registration.isFlagged;
    await registration.save();

    // Log this action as a special security alert if flagged
    if (registration.isFlagged) {
        await SecurityAlert.create({
            candidate: registration.candidate,
            exam: registration.exam,
            type: 'PROCTOR_FLAG',
            severity: 'HIGH',
            details: 'Proctor manually flagged this session for review.'
        });
    }

    return res.status(httpStatus.SUCCESS).json({
        status: 'success',
        isFlagged: registration.isFlagged
    });
});

// Terminate a candidate's session immediately
export const terminateCandidate = catchAsync(async (req, res, next) => {
    const { registrationId } = req.params;
    const { reason } = req.body;

    const registration = await Registration.findById(registrationId);
    if (!registration) {
        return next(new AppError("Registration not found!", httpStatus.NOT_FOUND));
    }

    registration.isTerminated = true;
    registration.terminationReason = reason || 'Manual termination by proctor';
    registration.status = 'CANCELLED';
    await registration.save();

    // Log the termination as a critical security alert
    await SecurityAlert.create({
        candidate: registration.candidate,
        exam: registration.exam,
        type: 'TERMINATION',
        severity: 'CRITICAL',
        details: `Exam terminated by proctor. Reason: ${registration.terminationReason}`
    });

    return res.status(httpStatus.SUCCESS).json({
        status: 'success',
        message: "Session terminated successfully"
    });
});

// Resolve a security alert
export const resolveAlert = catchAsync(async (req, res, next) => {
    const { alertId } = req.params;

    const alert = await SecurityAlert.findById(alertId);
    if (!alert) {
        return next(new AppError("Alert not found!", httpStatus.NOT_FOUND));
    }

    alert.isResolved = true;
    await alert.save();

    return res.status(httpStatus.SUCCESS).json({
        status: 'success',
        message: 'Alert marked as resolved'
    });
});

// Resolve all alerts for a specific room (Batch)
export const resolveAllRoomAlerts = catchAsync(async (req, res, next) => {
    const { id: roomId } = req.params;

    const room = await Room.findById(roomId);
    if (!room) return next(new AppError("Room not found!", httpStatus.NOT_FOUND));

    await SecurityAlert.updateMany(
        { exam: { $in: room.exams }, isResolved: false },
        { $set: { isResolved: true } }
    );

    return res.status(httpStatus.SUCCESS).json({
        status: 'success',
        message: 'All alerts in this room resolved'
    });
});
