import User from "../models/user.models.js";
import Course from "../models/course.models.js";
import Exam from "../models/exam.models.js";
import Question from "../models/question.models.js";
import Registration from "../models/registration.models.js";
import AuditLog from "../models/auditLog.models.js";
import xlsx from "xlsx";
import mongoose from "mongoose";
import AppError from "../utils/appError.js";
import httpStatus from "../utils/httpStatus.js";
import catchAsync from "../utils/catchAsync.js";
import auditLogger from "../utils/auditLogger.js";
import SecurityAlert from "../models/securityAlert.models.js";

// Course Routes
// Course Routes
export const getDashboardStats = catchAsync(async (req, res, next) => {
    const now = new Date();
    const startOfDay = new Date(now.setHours(0, 0, 0, 0));

    // Calculate last 7 days range
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // Get superuser IDs to exclude them from recent activity
    const superusers = await User.find({ role: 'SUPERUSER' }).select('_id');
    const superuserIds = superusers.map(u => u._id);

    const [
        totalExams,
        activeExams,
        totalCandidates,
        totalProctors,
        recentActivity,
        alertsToday,
        weeklyData
    ] = await Promise.all([
        Exam.countDocuments({ isDeleted: { $ne: true } }),
        Exam.countDocuments({
            isDeleted: { $ne: true },
            startTime: { $lte: new Date() },
            endTime: { $gte: new Date() }
        }),
        User.countDocuments({ role: 'CANDIDATE', isDeleted: { $ne: true } }),
        User.countDocuments({ role: 'PROCTOR', isDeleted: { $ne: true } }),
        AuditLog.find({ performedBy: { $nin: superuserIds } })
            .sort({ createdAt: -1 })
            .limit(10)
            .populate('performedBy', 'firstName lastName role'),
        SecurityAlert.countDocuments({
            createdAt: { $gte: startOfDay }
        }),
        Exam.aggregate([
            {
                $match: {
                    isDeleted: { $ne: true },
                    startTime: { $gte: sevenDaysAgo }
                }
            },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$startTime" } },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ])
    ]);

    // Format weekly data for chart (fill missing days with 0)
    const chartData = [];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        const dateStr = d.toISOString().split('T')[0];
        const dayName = days[d.getDay()];

        const found = weeklyData.find(item => item._id === dateStr);
        chartData.push({
            date: dateStr,
            day: dayName,
            count: found ? found.count : 0
        });
    }

    return res.status(httpStatus.SUCCESS).json({
        stats: {
            totalExams,
            activeExams,
            totalCandidates,
            totalProctors,
            alertsToday
        },
        recentActivity,
        weeklyStats: chartData
    });
});

export const createCourse = catchAsync(async (req, res, next) => {
    const { title, description } = req.body;

    if (!title) {
        return next(new AppError("Title is required!", httpStatus.BAD_REQUEST));
    }

    const course = await Course.create({ title, description });

    await auditLogger({
        action: 'CREATE',
        performedBy: req.user._id,
        targetType: 'Course',
        targetId: course._id,
        details: { title, description },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.COURSE_CREATED).json(course);
});

export const getAllCourses = catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 5, 1);
    const search = req.query.search?.trim() || '';
    const { date } = req.query;

    const filter = { isDeleted: { $ne: true } };

    if (search) {
        filter.title = { $regex: search, $options: 'i' };
    }

    if (date) {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setHours(23, 59, 59, 999);
        filter.createdAt = { $gte: start, $lte: end };
    }

    const [courses, total] = await Promise.all([
        Course.aggregate([
            { $match: filter },
            {
                $lookup: {
                    from: 'exams',
                    let: { courseId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $eq: ['$course', '$$courseId'] },
                                        { $ne: ['$isDeleted', true] }
                                    ]
                                }
                            }
                        },
                        { $project: { _id: 1 } }
                    ],
                    as: 'examinations'
                }
            },
            { $sort: { createdAt: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit }
        ]),
        Course.countDocuments(filter),
    ]);


    return res.status(httpStatus.SUCCESS).json({
        data: courses,
        total,
        page,
        totalPages: Math.ceil(total / limit),
    });
});

export const updateCourse = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { title, description } = req.body;

    if (!title) {
        return next(new AppError("Title is required!", httpStatus.BAD_REQUEST));
    }

    const course = await Course.findOne({ _id: id, isDeleted: { $ne: true } });

    if (!course) {
        return next(new AppError("Course not found!", httpStatus.NOT_FOUND));
    }

    const oldCourse = { title: course.title, description: course.description };
    course.title = title;
    course.description = description;
    await course.save();

    await auditLogger({
        action: 'UPDATE',
        performedBy: req.user._id,
        targetType: 'Course',
        targetId: course._id,
        details: {
            before: oldCourse,
            after: { title, description }
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json(course);
});

export const deleteCourse = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const course = await Course.findOne({ _id: id, isDeleted: { $ne: true } });

    if (!course) {
        return next(new AppError("Course not found!", httpStatus.NOT_FOUND));
    }

    // Check for any live exams associated with this course
    const now = new Date();
    const liveExams = await Exam.find({
        course: id,
        isDeleted: { $ne: true },
        startTime: { $lte: now },
        endTime: { $gte: now }
    });

    if (liveExams.length > 0) {
        return next(new AppError(
            `Cannot delete course: There are ${liveExams.length} live examinations currently in progress.`,
            httpStatus.BAD_REQUEST
        ));
    }

    course.isDeleted = true;
    course.deletedAt = now;
    await course.save();


    await auditLogger({
        action: 'DELETE',
        performedBy: req.user._id,
        targetType: 'Course',
        targetId: course._id,
        details: { title: course.title },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({ message: 'Course deleted successfully' });
});

export const getAllAuditLogs = catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 20, 1);
    const { action, targetType } = req.query;

    // 1. Identify all Superusers to exclude their logs from the Admin view
    const superusers = await User.find({ role: 'SUPERUSER' }).select('_id');
    const superuserIds = superusers.map(u => u._id);

    const filter = {
        performedBy: { $nin: superuserIds }
    };

    if (action) filter.action = action;
    if (targetType) filter.targetType = targetType;

    const [logs, total] = await Promise.all([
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
});

export const cloneCourseExams = catchAsync(async (req, res, next) => {
    const { id: courseId } = req.params;

    const course = await Course.findOne({ _id: courseId, isDeleted: { $ne: true } });
    if (!course) {
        return next(new AppError("Course not found!", httpStatus.NOT_FOUND));
    }

    const originalExams = await Exam.find({
        course: courseId,
        isDeleted: { $ne: true }
    });

    if (!originalExams.length) {
        return res.status(httpStatus.SUCCESS).json({
            message: "No exams to clone for this course",
            clonedCount: 0,
            data: []
        });
    }

    const clonedExams = [];

    for (const originalExam of originalExams) {
        const originalQuestions = await Question.find({
            exam: originalExam._id,
            isDeleted: { $ne: true }
        });

        const clonedExam = await Exam.create({
            title: originalExam.title,
            description: originalExam.description,
            course: originalExam.course,
            duration: originalExam.duration,
            passPercentage: originalExam.passPercentage,
            // Intentionally omit startTime and endTime so clones are drafts
            requireWebcam: originalExam.requireWebcam,
            requireScreenShare: originalExam.requireScreenShare,
            requireMic: originalExam.requireMic,
            browserLock: originalExam.browserLock,
            createdBy: req.user._id
        });

        if (originalQuestions.length > 0) {
            const questionsToCreate = originalQuestions.map(q => ({
                text: q.text,
                options: q.options,
                correctAnswer: q.correctAnswer,
                marks: q.marks,
                exam: clonedExam._id,
                type: q.type
            }));

            const createdQuestions = await Question.insertMany(questionsToCreate);
            clonedExam.questions = createdQuestions.map(q => q._id);
            await clonedExam.save();
        }

        // Link cloned exam to course
        await Course.findByIdAndUpdate(clonedExam.course, {
            $push: { examinations: clonedExam._id }
        });

        await auditLogger({
            action: 'CREATE',
            performedBy: req.user._id,
            targetType: 'Exam',
            targetId: clonedExam._id,
            details: {
                clonedFrom: originalExam._id,
                courseId,
                title: clonedExam.title
            },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        clonedExams.push(clonedExam);
    }

    return res.status(httpStatus.SUCCESS).json({
        message: `Cloned ${clonedExams.length} exams for this course`,
        clonedCount: clonedExams.length,
        data: clonedExams
    });
});

// Exam Routes
export const createExam = catchAsync(async (req, res, next) => {
    const {
        title, description, course, duration, passPercentage,
        startTime, endTime, requireWebcam, requireScreenShare, requireMic, browserLock
    } = req.body;

    if (!title) {
        return next(new AppError("Title is required!", httpStatus.BAD_REQUEST));
    }

    if (!course) {
        return next(new AppError("Associated course is required!", httpStatus.BAD_REQUEST));
    }

    if (!duration) {
        return next(new AppError("Duration is required!", httpStatus.BAD_REQUEST));
    }


    const exam = await Exam.create({
        title,
        description,
        course,
        duration,
        passPercentage,
        startTime,
        endTime,
        requireWebcam,
        requireScreenShare,
        requireMic,
        browserLock,
        createdBy: req.user._id
    });

    await auditLogger({
        action: 'CREATE',
        performedBy: req.user._id,
        targetType: 'Exam',
        targetId: exam._id,
        details: { title, course },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    // Add exam reference to the course
    await Course.findByIdAndUpdate(course, {
        $push: { examinations: exam._id }
    });


    return res.status(httpStatus.SUCCESS).json(exam);
});

export const getAllExams = catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 5, 1);
    const search = req.query.search?.trim() || '';
    const { course, status, startDate, endDate } = req.query;
    const now = new Date();

    // Base filter
    const filter = { isDeleted: { $ne: true } };

    // Search filter
    if (search) {
        filter.title = { $regex: search, $options: 'i' };
    }

    // Course filter
    if (course) {
        filter.course = new mongoose.Types.ObjectId(course);
    }

    // Status filter
    if (status) {
        if (status === 'LIVE') {
            filter.startTime = { $lte: now, $ne: null };
            filter.endTime = { $gte: now, $ne: null };
        } else if (status === 'SCHEDULED') {
            filter.startTime = { $gt: now, $ne: null };
        } else if (status === 'COMPLETED') {
            filter.endTime = { $lt: now, $ne: null };
        } else if (status === 'DRAFT') {
            filter.$or = [
                { startTime: { $exists: false } },
                { startTime: null },
                { endTime: { $exists: false } },
                { endTime: null }
            ];
        }
    }

    // Date range filter
    if (startDate || endDate) {
        const dateFilter = {};
        if (startDate) dateFilter.$gte = new Date(startDate);
        if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            dateFilter.$lte = end;
        }
        filter.startTime = { ...(filter.startTime || {}), ...dateFilter };
    }

    const [exams, total, scheduledCount] = await Promise.all([
        Exam.aggregate([
            { $match: filter },
            {
                $lookup: {
                    from: 'rooms',
                    let: { examId: '$_id' },
                    pipeline: [
                        {
                            $match: {
                                $expr: {
                                    $and: [
                                        { $in: ['$$examId', '$exams'] },
                                        { $ne: ['$isDeleted', true] }
                                    ]
                                }
                            }
                        },
                        { $project: { name: 1, _id: 1 } }
                    ],
                    as: 'assignedRooms'
                }
            },
            {
                $lookup: {
                    from: 'courses',
                    localField: 'course',
                    foreignField: '_id',
                    as: 'courseInfo'
                }
            },
            { $unwind: { path: '$courseInfo', preserveNullAndEmptyArrays: true } },
            { $sort: { createdAt: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
                $project: {
                    title: 1,
                    description: 1,
                    duration: 1,
                    passPercentage: 1,
                    startTime: 1,
                    endTime: 1,
                    requireWebcam: 1,
                    requireScreenShare: 1,
                    requireMic: 1,
                    browserLock: 1,
                    createdAt: 1,
                    course: '$courseInfo', // Rename to keep frontend compatibility
                    assignedRooms: 1,
                    isAssigned: { $gt: [{ $size: '$assignedRooms' }, 0] }
                }
            }
        ]),
        Exam.countDocuments(filter),
        Exam.countDocuments({
            isDeleted: { $ne: true },
            startTime: { $gt: now, $ne: null }
        })
    ]);

    return res.status(httpStatus.SUCCESS).json({
        data: exams,
        total,
        scheduledCount,
        page,
        totalPages: Math.ceil(total / limit),
    });
});

export const updateExam = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const {
        title, description, course, duration, passPercentage,
        startTime, endTime, requireWebcam, requireScreenShare, requireMic, browserLock
    } = req.body;

    if (!title) {
        return next(new AppError("Title is required!", httpStatus.BAD_REQUEST));
    }

    const exam = await Exam.findOne({ _id: id, isDeleted: { $ne: true } });

    if (!exam) {
        return next(new AppError("Exam not found!", httpStatus.NOT_FOUND));
    }


    const oldExam = { ...exam.toObject() };

    exam.title = title;
    exam.description = description;
    exam.course = course;
    exam.duration = duration;
    exam.passPercentage = passPercentage;
    exam.startTime = startTime;
    exam.endTime = endTime;
    exam.requireWebcam = requireWebcam;
    exam.requireScreenShare = requireScreenShare;
    exam.requireMic = requireMic;
    exam.browserLock = browserLock;
    exam.updatedAt = Date.now();

    await exam.save();

    // If course changed, update both courses' examinations arrays
    if (oldExam.course && oldExam.course.toString() !== course.toString()) {
        // Remove from old course
        await Course.findByIdAndUpdate(oldExam.course, {
            $pull: { examinations: exam._id }
        });
        // Add to new course
        await Course.findByIdAndUpdate(course, {
            $push: { examinations: exam._id }
        });
    }

    // BROADCAST: If exam ended (endTime is now or in the past), notify candidates via socket
    const now = new Date();
    const updatedEndTime = new Date(endTime);
    if (updatedEndTime <= now) {
        const io = req.app.get('io');
        if (io) {
            io.to(`exam:${exam._id}`).emit('exam_ended', {
                examId: exam._id,
                message: "This exam has been ended by the administrator."
            });
            console.log(`Broadcasting exam_ended to room: exam:${exam._id}`);
        }
    }


    await auditLogger({
        action: 'UPDATE',
        performedBy: req.user._id,
        targetType: 'Exam',
        targetId: exam._id,
        details: {
            before: { title: oldExam.title, duration: oldExam.duration },
            after: { title, duration }
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json(exam);
});

export const getExam = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const exam = await Exam.findById(id).populate('course', 'title');
    if (!exam) {
        return next(new AppError("Exam not found", httpStatus.NOT_FOUND));
    }
    return res.status(httpStatus.SUCCESS).json({
        status: 'success',
        data: exam
    });
});

export const deleteExam = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const exam = await Exam.findOne({ _id: id, isDeleted: { $ne: true } });

    if (!exam) {
        return next(new AppError("Exam not found!", httpStatus.NOT_FOUND));
    }

    exam.isDeleted = true;
    exam.deletedAt = new Date();
    await exam.save();

    // Remove exam reference from the course
    await Course.findByIdAndUpdate(exam.course, {
        $pull: { examinations: exam._id }
    });


    await auditLogger({
        action: 'DELETE',
        performedBy: req.user._id,
        targetType: 'Exam',
        targetId: exam._id,
        details: { title: exam.title },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({ message: 'Exam deleted successfully' });
});

export const cloneExam = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const originalExam = await Exam.findOne({ _id: id, isDeleted: { $ne: true } });

    if (!originalExam) {
        return next(new AppError("Exam not found!", httpStatus.NOT_FOUND));
    }

    // Fetch all non-deleted questions for the original exam
    const originalQuestions = await Question.find({
        exam: originalExam._id,
        isDeleted: { $ne: true }
    });

    // Create the cloned exam without scheduling so it remains in Draft mode
    const clonedExam = await Exam.create({
        title: originalExam.title,
        description: originalExam.description,
        course: originalExam.course,
        duration: originalExam.duration,
        passPercentage: originalExam.passPercentage,
        // Intentionally omit startTime and endTime so admin can schedule later
        requireWebcam: originalExam.requireWebcam,
        requireScreenShare: originalExam.requireScreenShare,
        requireMic: originalExam.requireMic,
        browserLock: originalExam.browserLock,
        createdBy: req.user._id
    });

    // Clone questions (text, options, marked/correct answers, marks, type)
    let clonedQuestionIds = [];
    if (originalQuestions.length > 0) {
        const questionsToCreate = originalQuestions.map(q => ({
            text: q.text,
            options: q.options,
            correctAnswer: q.correctAnswer,
            marks: q.marks,
            exam: clonedExam._id,
            type: q.type
        }));

        const createdQuestions = await Question.insertMany(questionsToCreate);
        clonedQuestionIds = createdQuestions.map(q => q._id);

        clonedExam.questions = clonedQuestionIds;
        await clonedExam.save();
    }

    // Link cloned exam to its course for dashboards and relationships
    if (clonedExam.course) {
        await Course.findByIdAndUpdate(clonedExam.course, {
            $push: { examinations: clonedExam._id }
        });
    }

    await auditLogger({
        action: 'CREATE',
        performedBy: req.user._id,
        targetType: 'Exam',
        targetId: clonedExam._id,
        details: {
            clonedFrom: originalExam._id,
            title: clonedExam.title
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({
        message: "Exam cloned successfully",
        data: clonedExam
    });
});

// ── Question Routes ────────────────────────────────────────────────────────

export const addQuestion = catchAsync(async (req, res, next) => {
    const { examId } = req.params;
    const { text, options, correctAnswer, marks, type } = req.body;

    const exam = await Exam.findById(examId);
    if (!exam) return next(new AppError("Exam not found!", httpStatus.NOT_FOUND));

    const question = await Question.create({
        text, options, correctAnswer, marks, type, exam: examId
    });

    // Link question to exam
    exam.questions.push(question._id);
    await exam.save();

    await auditLogger({
        action: 'CREATE',
        performedBy: req.user._id,
        targetType: 'Question',
        targetId: question._id,
        details: { text, examId },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json(question);
});

export const getExamQuestions = catchAsync(async (req, res, next) => {
    const { examId } = req.params;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 10, 1);
    const skip = (page - 1) * limit;

    const [questions, total, totalMarksResult] = await Promise.all([
        Question.find({ exam: examId, isDeleted: { $ne: true } })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Question.countDocuments({ exam: examId, isDeleted: { $ne: true } }),
        Question.aggregate([
            { $match: { exam: new mongoose.Types.ObjectId(examId), isDeleted: { $ne: true } } },
            { $group: { _id: null, total: { $sum: "$marks" } } }
        ])
    ]);

    const totalMarks = totalMarksResult.length > 0 ? totalMarksResult[0].total : 0;

    return res.status(httpStatus.SUCCESS).json({
        data: questions,
        total,
        page,
        totalPages: Math.ceil(total / limit),
        totalMarks
    });
});

export const updateQuestion = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { text, options, correctAnswer, marks, type } = req.body;

    const question = await Question.findOneAndUpdate(
        { _id: id, isDeleted: { $ne: true } },
        { text, options, correctAnswer, marks, type },
        { new: true, runValidators: true }
    );

    if (!question) return next(new AppError("Question not found!", httpStatus.NOT_FOUND));

    await auditLogger({
        action: 'UPDATE',
        performedBy: req.user._id,
        targetType: 'Question',
        targetId: question._id,
        details: { text },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json(question);
});

export const deleteQuestion = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const question = await Question.findOne({ _id: id, isDeleted: { $ne: true } });
    if (!question) return next(new AppError("Question not found!", httpStatus.NOT_FOUND));

    question.isDeleted = true;
    await question.save();

    // Also remove from exam's question array
    await Exam.findByIdAndUpdate(question.exam, {
        $pull: { questions: question._id }
    });

    await auditLogger({
        action: 'DELETE',
        performedBy: req.user._id,
        targetType: 'Question',
        targetId: question._id,
        details: { text: question.text },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({ message: "Question deleted successfully" });
});

export const bulkImportQuestions = catchAsync(async (req, res, next) => {
    const { examId } = req.params;
    if (!req.file) return next(new AppError("Please upload an Excel file!", httpStatus.BAD_REQUEST));

    const exam = await Exam.findById(examId);
    if (!exam) return next(new AppError("Exam not found!", httpStatus.NOT_FOUND));

    // Read the file from buffer
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    if (!data.length) return next(new AppError("Excel file is empty!", httpStatus.BAD_REQUEST));

    // Map and validate questions with high resilience
    const questionsToCreate = data.map((row, index) => {
        // Stringify and trim to handle potential numbers from Excel and whitespace
        const getStr = (val) => (val !== undefined && val !== null) ? String(val).trim() : "";

        // Helper to find value from row using "Super-Fuzzy" header matching
        const findVal = (possibleHeaders) => {
            const keys = Object.keys(row);
            const normalizedPossible = possibleHeaders.map(h => h.toLowerCase().replace(/\s+/g, ''));

            const match = keys.find(k => {
                const normalizedKey = k.toLowerCase().replace(/\s+/g, '');
                return normalizedPossible.includes(normalizedKey);
            });
            return row[match];
        };

        const rawOptions = [
            getStr(findVal(['Option A', 'Option 1'])),
            getStr(findVal(['Option B', 'Option 2'])),
            getStr(findVal(['Option C', 'Option 3'])),
            getStr(findVal(['Option D', 'Option 4']))
        ].filter(opt => opt !== "");

        // Handle Correct Answer with extra care (could be boolean from Excel)
        let rawCorrect = findVal(['Correct Answer', 'Answer', 'CorrectAnswer']);
        if (typeof rawCorrect === 'boolean') rawCorrect = rawCorrect ? "True" : "False";
        rawCorrect = getStr(rawCorrect);

        let finalCorrect = rawCorrect;
        const matchingOption = rawOptions.find(opt => opt.toLowerCase() === rawCorrect.toLowerCase());
        if (matchingOption) finalCorrect = matchingOption;

        const questionText = getStr(findVal(['Question', 'Question Text', 'Ques', 'Text']));

        // Row-level validation before proceeding to avoid generic Mongoose errors
        if (!questionText) throw new AppError(`Row ${index + 2}: Question text is missing`, httpStatus.BAD_REQUEST);
        if (rawOptions.length < 2) throw new AppError(`Row ${index + 2}: At least 2 options are required`, httpStatus.BAD_REQUEST);
        if (!finalCorrect) throw new AppError(`Row ${index + 2}: Correct answer is missing or doesn't match any option`, httpStatus.BAD_REQUEST);

        return {
            text: questionText,
            options: rawOptions,
            correctAnswer: finalCorrect,
            marks: parseInt(getStr(findVal(['Marks', 'Mark', 'Score']))) || 1,
            exam: examId,
            type: rawOptions.length > 2 ? 'MCQ' : 'TRUE_FALSE'
        };
    });

    const createdQuestions = await Question.insertMany(questionsToCreate);

    // Link all new questions to the exam
    exam.questions.push(...createdQuestions.map(q => q._id));
    await exam.save();

    await auditLogger({
        action: 'CREATE',
        performedBy: req.user._id,
        targetType: 'Question',
        targetId: examId,
        details: { count: createdQuestions.length, action: 'BULK_IMPORT' },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({
        message: `${createdQuestions.length} questions imported successfully`,
        count: createdQuestions.length
    });
});

export const deleteAllQuestions = catchAsync(async (req, res, next) => {
    const { examId } = req.params;

    const exam = await Exam.findById(examId);
    if (!exam) return next(new AppError("Exam not found!", httpStatus.NOT_FOUND));

    // Soft delete all questions for this exam
    await Question.updateMany(
        { exam: examId, isDeleted: { $ne: true } },
        { isDeleted: true, deletedAt: new Date() }
    );

    // Clear the questions array in the exam
    const questionCount = exam.questions.length;
    exam.questions = [];
    await exam.save();

    await auditLogger({
        action: 'DELETE',
        performedBy: req.user._id,
        targetType: 'Question',
        targetId: examId,
        details: { action: 'DELETE_ALL_QUESTIONS', count: questionCount },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({
        message: "All questions deleted successfully",
        count: questionCount
    });
});

// Proctor CRUD Routes
export const getAllProctors = catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 10, 1);
    const search = req.query.search?.trim() || '';

    const filter = {
        role: 'PROCTOR',
        isDeleted: { $ne: true },
        ...(search && {
            $or: [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ]
        })
    };

    const [proctors, total] = await Promise.all([
        User.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .select('-password'),
        User.countDocuments(filter)
    ]);

    return res.status(httpStatus.SUCCESS).json({
        data: proctors,
        total,
        page,
        totalPages: Math.ceil(total / limit)
    });
});

export const addProctor = catchAsync(async (req, res, next) => {
    let { firstName, lastName, email, dob, password } = req.body;

    if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !dob?.trim()) {
        return next(new AppError("Missing required fields (First Name, Last Name, Email, DOB)", httpStatus.BAD_REQUEST));
    }

    // Generate password: firstName (lowercase) + birth year
    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) {
        return next(new AppError("Invalid Date of Birth format", httpStatus.BAD_REQUEST));
    }
    const birthYear = birthDate.getFullYear();
    const generatedPassword = `${firstName.trim().toLowerCase().replace(/\s+/g, '')}${birthYear}`;

    email = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return next(new AppError("Email already registered", httpStatus.BAD_REQUEST));
    }

    const proctor = await User.create({
        firstName, lastName, email, dob,
        password: generatedPassword,
        role: 'PROCTOR'
    });

    await auditLogger({
        action: 'CREATE',
        performedBy: req.user._id,
        targetType: 'User',
        targetId: proctor._id,
        details: { firstName, lastName, email, role: 'PROCTOR' },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    const proctorObj = proctor.toObject();
    delete proctorObj.password;

    return res.status(httpStatus.SUCCESS).json(proctorObj);
});

export const updateProctor = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { firstName, lastName, dob, isActive } = req.body;

    const proctor = await User.findOne({ _id: id, role: 'PROCTOR', isDeleted: { $ne: true } });
    if (!proctor) {
        return next(new AppError("Proctor not found", httpStatus.NOT_FOUND));
    }

    const oldData = {
        firstName: proctor.firstName,
        lastName: proctor.lastName,
        dob: proctor.dob,
        isActive: proctor.isActive
    };

    if (firstName) proctor.firstName = firstName;
    if (lastName) proctor.lastName = lastName;
    if (dob) proctor.dob = dob;

    if (typeof isActive === 'boolean') {
        proctor.isActive = isActive;
    }

    await proctor.save();

    await auditLogger({
        action: 'UPDATE',
        performedBy: req.user._id,
        targetType: 'User',
        targetId: proctor._id,
        details: {
            before: oldData,
            after: {
                firstName: proctor.firstName,
                lastName: proctor.lastName,
                dob: proctor.dob,
                isActive: proctor.isActive
            }
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    const proctorObj = proctor.toObject();
    delete proctorObj.password;

    return res.status(httpStatus.SUCCESS).json(proctorObj);
});

export const deleteProctor = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const proctor = await User.findOne({ _id: id, role: 'PROCTOR', isDeleted: { $ne: true } });
    if (!proctor) {
        return next(new AppError("Proctor not found", httpStatus.NOT_FOUND));
    }

    proctor.isDeleted = true;
    await proctor.save();

    await auditLogger({
        action: 'DELETE',
        performedBy: req.user._id,
        targetType: 'User',
        targetId: id,
        details: { firstName: proctor.firstName, lastName: proctor.lastName, email: proctor.email },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({ message: "Proctor deleted successfully" });
});

export const getExamResults = catchAsync(async (req, res, next) => {
    const { examId } = req.params;

    const exam = await Exam.findById(examId);
    if (!exam) {
        return next(new AppError("Exam not found", httpStatus.NOT_FOUND));
    }

    // Calculate total possible marks for this exam consistently
    const questions = await Question.find({ exam: examId, isDeleted: { $ne: true } });
    const totalPossibleMarks = questions.reduce((acc, q) => acc + (q.marks || 0), 0);

    const results = await Registration.find({ exam: examId })
        .populate('candidate', 'firstName lastName email')
        .sort({ score: -1 });

    // Ensure 'passed' status is calculated for all results (including legacy ones)
    const processedResults = results.map(reg => {
        const doc = reg.toObject ? reg.toObject() : reg;
        if (doc.status === 'COMPLETED' && doc.passed == null) {
            const achievedPercentage = totalPossibleMarks > 0 ? (doc.score / totalPossibleMarks) * 100 : 0;
            doc.passed = achievedPercentage >= (exam.passPercentage || 60);
        }
        return doc;
    });

    return res.status(httpStatus.SUCCESS).json({
        status: 'success',
        results: processedResults,
        totalPossibleMarks,
        passPercentage: exam.passPercentage
    });
});

export const getRegistrationDetails = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const registration = await Registration.findById(id)
        .populate('candidate', 'firstName lastName email')
        .populate('exam', 'title duration passPercentage')
        .populate('answers.question', 'text options correctAnswer marks type');

    if (!registration) {
        return next(new AppError("Registration not found", httpStatus.NOT_FOUND));
    }

    return res.status(httpStatus.SUCCESS).json({
        status: 'success',
        data: registration
    });
});
