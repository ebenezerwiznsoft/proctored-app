import User from "../models/user.models.js";
import Exam from "../models/exam.models.js";
import Registration from "../models/registration.models.js";
import Question from "../models/question.models.js";
import catchAsync from "../utils/catchAsync.js";
import SecurityAlert from "../models/securityAlert.models.js";
import AppError from "../utils/appError.js";
import httpStatus from "../utils/httpStatus.js";
import auditLogger from "../utils/auditLogger.js";
import xlsx from "xlsx";

// ... (existing functions) ...

// Get the active or next upcoming exam for the logged-in candidate
export const getActiveExam = catchAsync(async (req, res, next) => {
    const now = new Date();

    // Find all registrations for this candidate
    const registrations = await Registration.find({
        candidate: req.user._id,
        status: { $ne: 'COMPLETED' }
    }).populate({
        path: 'exam',
        select: 'title startTime endTime duration proctoringSettings instructions requireWebcam requireScreenShare requireMic browserLock'
    });

    if (!registrations || registrations.length === 0) {
        return res.status(httpStatus.SUCCESS).json({ active: false, message: "No active registrations found." });
    }

    // Filter for exams that are either LIVE or UPCOMING
    const activeExam = registrations.find(reg => {
        const exam = reg.exam;
        if (!exam || !exam.startTime || !exam.endTime) return false;

        // Live: now is between start and end
        const isLive = now >= new Date(exam.startTime) && now <= new Date(exam.endTime);
        // Upcoming: starts in the future
        const isUpcoming = now < new Date(exam.startTime);

        return isLive || isUpcoming;
    });

    if (!activeExam) {
        return res.status(httpStatus.SUCCESS).json({ active: false, message: "No currently live or upcoming exams." });
    }

    return res.status(httpStatus.SUCCESS).json({
        active: true,
        registration: activeExam,
        isLive: now >= new Date(activeExam.exam.startTime)
    });
});

// Start the exam (Formal activation)
export const startExam = catchAsync(async (req, res, next) => {
    const { id: registrationId } = req.params;
    const now = new Date();

    const registration = await Registration.findOne({
        _id: registrationId,
        candidate: req.user._id
    }).populate('exam');

    if (!registration) {
        return next(new AppError("Registration not found!", httpStatus.NOT_FOUND));
    }

    if (registration.status === 'COMPLETED') {
        return next(new AppError("You have already completed this exam.", httpStatus.BAD_REQUEST));
    }

    if (registration.isTerminated) {
        return next(new AppError(`This exam session has been terminated: ${registration.terminationReason || 'Violation of rules'}`, httpStatus.FORBIDDEN));
    }

    const exam = registration.exam;
    if (now < new Date(exam.startTime)) {
        return next(new AppError("This exam hasn't started yet.", httpStatus.BAD_REQUEST));
    }
    if (now > new Date(exam.endTime)) {
        return next(new AppError("This exam has already ended.", httpStatus.BAD_REQUEST));
    }

    // Update status to STARTED if not already
    if (registration.status !== 'STARTED') {
        registration.status = 'STARTED';
        registration.startTime = now;
        await registration.save();
    }

    // Fetch questions only when test starts
    const questions = await Question.find({ exam: exam._id, isDeleted: { $ne: true } })
        .select('-correctAnswer'); // Security: Do not send correct answers to client

    return res.status(httpStatus.SUCCESS).json({
        message: "Exam session started",
        questions,
        examId: exam._id,
        endTime: exam.endTime,
        requireWebcam: exam.requireWebcam,
        requireScreenShare: exam.requireScreenShare,
        requireMic: exam.requireMic,
        browserLock: exam.browserLock
    });
});

// Submit final answers
export const submitExam = catchAsync(async (req, res, next) => {
    const { id: registrationId } = req.params;
    let { answers } = req.body; // Array of { questionId, selectedOption }

    if (!answers || !Array.isArray(answers)) {
        console.warn(`Invalid or missing answers array for registration: ${registrationId}. Defaulting to empty.`);
        answers = [];
    }

    const registration = await Registration.findOne({
        _id: registrationId,
        candidate: req.user._id
    }).populate('exam');

    if (!registration) {
        return next(new AppError("Registration not found!", httpStatus.NOT_FOUND));
    }

    if (registration.isTerminated) {
        return next(new AppError("This session has been terminated. Submission is prohibited.", httpStatus.FORBIDDEN));
    }

    if (registration.status === 'COMPLETED') {
        return next(new AppError("Exam already submitted!", httpStatus.BAD_REQUEST));
    }

    // 1. Calculate Score against only non-deleted questions
    const questions = await Question.find({ exam: registration.exam._id, isDeleted: { $ne: true } });
    let totalScore = 0;
    const totalPossibleMarks = questions.reduce((acc, q) => acc + (q.marks || 0), 0);
    const processedAnswers = [];

    questions.forEach(q => {
        const userAnswer = answers.find(a => a.questionId === q._id.toString());
        const isCorrect = userAnswer?.selectedOption === q.correctAnswer;
        const points = isCorrect ? q.marks : 0;
        if (isCorrect) totalScore += points;

        processedAnswers.push({
            question: q._id,
            selectedOption: userAnswer?.selectedOption || null,
            isCorrect,
            points
        });
    });

    // 2. Update Registration
    const now = new Date();
    registration.status = 'COMPLETED';
    registration.endTime = now;
    registration.answers = processedAnswers;
    registration.score = totalScore;

    // 3. Pass/Fail Logic
    const achievedPercentage = totalPossibleMarks > 0 ? (totalScore / totalPossibleMarks) * 100 : 0;
    registration.passed = achievedPercentage >= (registration.exam.passPercentage || 60);

    await registration.save();

    await auditLogger({
        action: 'SUBMIT_EXAM',
        performedBy: req.user._id,
        targetType: 'Registration',
        targetId: registration._id,
        details: { score: totalScore, examTitle: registration.exam.title },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({
        message: "Exam submitted successfully",
        score: totalScore
    });
});

// Get all candidates with pagination and search
export const getAllCandidates = catchAsync(async (req, res, next) => {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 10, 1);
    const search = req.query.search?.trim() || '';

    const role = req.query.role || 'CANDIDATE';
    const filter = {
        role,
        isDeleted: { $ne: true },
        ...(search && {
            $or: [
                { firstName: { $regex: search, $options: 'i' } },
                { lastName: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ]
        })
    };

    const [candidates, total] = await Promise.all([
        User.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .select('-password'),
        User.countDocuments(filter)
    ]);

    return res.status(httpStatus.SUCCESS).json({
        data: candidates,
        total,
        page,
        totalPages: Math.ceil(total / limit)
    });
});

// Add a single candidate manually
export const addCandidate = catchAsync(async (req, res, next) => {
    let { firstName, lastName, email, dob } = req.body;

    // 1. Basic Validation
    const missing = [];
    if (!firstName?.trim()) missing.push('First Name');
    if (!lastName?.trim()) missing.push('Last Name');
    if (!email?.trim()) missing.push('Email');
    if (!dob?.trim()) missing.push('Date of Birth');

    if (missing.length > 0) {
        return next(new AppError(`Validation Failed. Missing: ${missing.join(', ')}`, httpStatus.BAD_REQUEST));
    }

    // Trim inputs
    firstName = firstName.trim();
    lastName = lastName.trim();
    email = email.trim().toLowerCase();
    dob = dob.trim();

    // 2. Date Parsing
    let birthDate = new Date(dob);

    // Handle DD-MM-YYYY format if browser/user sends it
    if (isNaN(birthDate.getTime()) && dob.includes('-')) {
        const parts = dob.split('-');
        if (parts.length === 3) {
            // Check if it's DD-MM-YYYY
            if (parts[0].length === 2 && parts[2].length === 4) {
                birthDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
            }
        }
    }

    if (isNaN(birthDate.getTime())) {
        return next(new AppError(`Invalid Date of Birth format: ${dob}. Please use YYYY-MM-DD or DD-MM-YYYY.`, httpStatus.BAD_REQUEST));
    }

    const birthYear = birthDate.getFullYear();

    // 3. Duplicate Check
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        return next(new AppError(`Email already registered: ${email}`, httpStatus.BAD_REQUEST));
    }

    // 4. Creation
    const generatedPassword = `${firstName.toLowerCase()}${birthYear}`;

    try {
        const candidate = await User.create({
            firstName,
            lastName,
            email,
            dob: birthDate,
            password: generatedPassword,
            role: req.body.role || 'CANDIDATE'
        });

        await auditLogger({
            action: 'CREATE',
            performedBy: req.user._id,
            targetType: 'User',
            targetId: candidate._id,
            details: { firstName, lastName, email, dob: birthDate, role: 'CANDIDATE' },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        const candidateObj = candidate.toObject();
        delete candidateObj.password;

        return res.status(httpStatus.SUCCESS).json(candidateObj);
    } catch (err) {
        return next(new AppError(`Database Error: ${err.message}`, httpStatus.INTERNAL_SERVER_ERROR));
    }
});

// Register a candidate for an exam with overlap guard
export const registerCandidateForExam = catchAsync(async (req, res, next) => {
    const { id: candidateId } = req.params;
    const { examId } = req.body;

    if (!candidateId || !examId) {
        return next(new AppError("Candidate ID and Exam ID are required!", httpStatus.BAD_REQUEST));
    }

    // 1. Check if candidate and exam exist
    const [candidate, exam] = await Promise.all([
        User.findOne({ _id: candidateId, role: 'CANDIDATE' }),
        Exam.findOne({ _id: examId, isDeleted: { $ne: true } })
    ]);

    if (!candidate) return next(new AppError("Candidate not found!", httpStatus.NOT_FOUND));
    if (!exam) return next(new AppError("Exam not found!", httpStatus.NOT_FOUND));

    // 2. Check if already registered
    const existingRegistration = await Registration.findOne({ candidate: candidateId, exam: examId });
    if (existingRegistration) {
        return next(new AppError("Candidate is already registered for this exam!", httpStatus.BAD_REQUEST));
    }

    // 3. Conflict Guard: Check if candidate has any other exam registration that overlaps
    const registrations = await Registration.find({ candidate: candidateId }).populate('exam');

    const conflict = registrations.find(reg => {
        const regExam = reg.exam;
        if (!regExam || !regExam.startTime || !regExam.endTime || !exam.startTime || !exam.endTime) return false;

        return new Date(exam.startTime) < new Date(regExam.endTime) &&
            new Date(regExam.startTime) < new Date(exam.endTime);
    });

    if (conflict) {
        return next(new AppError(
            `Enrollment Conflict: This student is already enrolled in "${conflict.exam.title}" which overlaps with this time slot.`,
            httpStatus.BAD_REQUEST
        ));
    }

    // 4. Create Registration
    const registration = await Registration.create({
        candidate: candidateId,
        exam: examId
    });

    await auditLogger({
        action: 'ENROLL',
        performedBy: req.user._id,
        targetType: 'Registration',
        targetId: registration._id,
        details: {
            candidateId,
            candidateName: `${candidate.firstName} ${candidate.lastName}`,
            examId,
            examTitle: exam.title
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json(registration);
});
// Update candidate details
export const updateCandidate = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { firstName, lastName, dob, isActive } = req.body;

    const candidate = await User.findOne({ _id: id });
    if (!candidate || (candidate.role === 'ADMIN' && req.user.role !== 'SUPERUSER')) {
        return next(new AppError("User not found or cannot be modified!", httpStatus.NOT_FOUND));
    }

    const oldData = {
        firstName: candidate.firstName,
        lastName: candidate.lastName,
        email: candidate.email,
        dob: candidate.dob,
        role: candidate.role,
        isActive: candidate.isActive
    };

    if (firstName !== undefined) candidate.firstName = firstName;
    if (lastName !== undefined) candidate.lastName = lastName;
    if (dob !== undefined) candidate.dob = dob;
    if (req.body.role !== undefined) candidate.role = req.body.role;

    // Handle Deactivation/Activation (New)
    if (typeof isActive === 'boolean') {
        candidate.isActive = isActive;
    }


    // Optional: Update password if name or dob changed? 
    // Usually better to keep it stable unless requested.
    // For now, let's keep the existing password to avoid disrupting the user.

    await candidate.save();

    await auditLogger({
        action: 'UPDATE',
        performedBy: req.user._id,
        targetType: 'User',
        targetId: candidate._id,
        details: {
            before: oldData,
            after: {
                firstName: candidate.firstName,
                lastName: candidate.lastName,
                email: candidate.email,
                dob: candidate.dob,
                role: candidate.role,
                isActive: candidate.isActive
            }
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    const candidateObj = candidate.toObject();
    delete candidateObj.password;

    return res.status(httpStatus.SUCCESS).json(candidateObj);
});

// Delete a candidate (Soft delete)
export const deleteCandidate = catchAsync(async (req, res, next) => {
    const { id } = req.params;

    const candidate = await User.findOne({ _id: id, role: 'CANDIDATE', isDeleted: { $ne: true } });
    if (!candidate) {
        return next(new AppError("Candidate not found!", httpStatus.NOT_FOUND));
    }

    candidate.isDeleted = true;
    candidate.deletedAt = new Date();
    await candidate.save();

    await auditLogger({
        action: 'DELETE',
        performedBy: req.user._id,
        targetType: 'User',
        targetId: id,
        details: { firstName: candidate.firstName, lastName: candidate.lastName, email: candidate.email, status: 'SOFT_DELETED' },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({ message: "Candidate deleted successfully" });
});

// Bulk import candidates from Excel
export const bulkImportCandidates = catchAsync(async (req, res, next) => {
    console.log("Headers:", req.headers);
    console.log("File:", req.file);
    if (!req.file) {
        return next(new AppError("Please upload an Excel file!", httpStatus.BAD_REQUEST));
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    if (!data.length) {
        return next(new AppError("Excel file is empty!", httpStatus.BAD_REQUEST));
    }

    const results = {
        success: 0,
        failed: 0,
        errors: []
    };

    for (const row of data) {
        try {
            const firstName = row['First Name'] || row['FirstName'] || row['first_name'];
            const lastName = row['Last Name'] || row['LastName'] || row['last_name'];
            const email = row['Email'] || row['email'];
            const dob = row['DOB'] || row['Date of Birth'] || row['dob'];

            if (!firstName || !lastName || !email || !dob) {
                results.failed++;
                results.errors.push(`Missing required fields (Name, Email, or DOB) for row: ${JSON.stringify(row)}`);
                continue;
            }

            const existingUser = await User.findOne({ email });
            if (existingUser) {
                results.failed++;
                results.errors.push(`User already exists with email: ${email}`);
                continue;
            }

            // 2. Date Parsing
            let birthDate = null;
            if (typeof dob === 'number') {
                // Handle Excel serial date
                birthDate = new Date((dob - 25569) * 86400 * 1000);
            } else if (typeof dob === 'string') {
                birthDate = new Date(dob);
                // Handle DD-MM-YYYY format
                if (isNaN(birthDate.getTime()) && dob.includes('-')) {
                    const parts = dob.trim().split('-');
                    if (parts.length === 3) {
                        if (parts[0].length === 2 && parts[2].length === 4) {
                            birthDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
                        }
                    }
                }
            }

            if (!birthDate || isNaN(birthDate.getTime())) {
                results.failed++;
                results.errors.push(`Invalid date format for ${email}: ${dob}. Use YYYY-MM-DD or DD-MM-YYYY.`);
                continue;
            }

            // Dynamic password: firstName (lowercase) + birth year
            const birthYear = birthDate.getFullYear();
            const generatedPassword = `${firstName.toLowerCase().replace(/\s+/g, '')}${birthYear}`;

            await User.create({
                firstName,
                lastName,
                email,
                dob: birthDate,
                password: generatedPassword,
                role: 'CANDIDATE'
            });
            results.success++;
        } catch (err) {
            results.failed++;
            results.errors.push(`Error processing row: ${err.message}`);
        }
    }

    await auditLogger({
        action: 'BULK_IMPORT',
        performedBy: req.user._id,
        targetType: 'User',
        details: { successCount: results.success, failedCount: results.failed },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({
        message: `${results.success} candidates imported successfully. ${results.failed} failed.`,
        results
    });
});

// Unregister a candidate from an exam
export const removeCandidateFromExam = catchAsync(async (req, res, next) => {
    const { id: candidateId } = req.params;
    const { examId } = req.body;

    if (!candidateId || !examId) {
        return next(new AppError("Candidate ID and Exam ID are required!", httpStatus.BAD_REQUEST));
    }

    // Fetch details for audit log before deletion (or use find returns if details are needed)
    const [candidate, exam] = await Promise.all([
        User.findById(candidateId),
        Exam.findById(examId)
    ]);

    const registration = await Registration.findOneAndDelete({
        candidate: candidateId,
        exam: examId
    });

    if (!registration) {
        return next(new AppError("Registration not found!", httpStatus.NOT_FOUND));
    }

    await auditLogger({
        action: 'UNENROLL',
        performedBy: req.user._id,
        targetType: 'Registration',
        targetId: registration._id,
        details: {
            candidateId,
            candidateName: candidate ? `${candidate.firstName} ${candidate.lastName}` : 'Unknown Candidate',
            examId,
            examTitle: exam ? exam.title : 'Unknown Exam'
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
    });

    return res.status(httpStatus.SUCCESS).json({ message: "Candidate unenrolled successfully" });
});

// Get all registrations for a specific exam (to show who is already enrolled)
export const getCandidatesForExam = catchAsync(async (req, res, next) => {
    const { examId } = req.params;

    const registrations = await Registration.find({ exam: examId })
        .populate('candidate', 'firstName lastName email');

    return res.status(httpStatus.SUCCESS).json({
        data: registrations.map(reg => reg.candidate)
    });
});

// Log a security alert during an exam
export const logSecurityAlert = catchAsync(async (req, res, next) => {
    const { examId, type, details, severity } = req.body;
    const candidateId = req.user._id;

    if (!examId || !type || !details) {
        return next(new AppError("Exam ID, type, and details are required!", httpStatus.BAD_REQUEST));
    }

    const alert = await SecurityAlert.create({
        candidate: candidateId,
        exam: examId,
        type,
        details,
        severity: severity || 'MEDIUM'
    });

    return res.status(httpStatus.CREATED).json({
        status: 'success',
        data: alert
    });
});
