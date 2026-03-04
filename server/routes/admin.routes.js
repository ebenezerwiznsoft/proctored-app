import express from "express";
import {
    createCourse, getAllCourses, updateCourse,
    deleteCourse, getAllAuditLogs, cloneCourseExams,
    createExam, getAllExams, updateExam, deleteExam, getExam, cloneExam,
    addQuestion, getExamQuestions, updateQuestion, deleteQuestion, bulkImportQuestions, deleteAllQuestions,
    getAllProctors, addProctor, updateProctor, deleteProctor, getExamResults, getRegistrationDetails,
    getDashboardStats
} from "../controllers/admin.controller.js";

import {
    createRoom, getAllRooms, updateRoom, deleteRoom, getRoomReport
} from "../controllers/room.controller.js";

import {
    getAllCandidates, addCandidate, updateCandidate, deleteCandidate, bulkImportCandidates,
    registerCandidateForExam, removeCandidateFromExam, getCandidatesForExam
} from "../controllers/candidate.controller.js";
import { protect, restrictTo } from "../middlewares/auth.middleware.js";

import multer from "multer";

const storage = multer.memoryStorage();
const upload = multer({ storage });

const router = express.Router();

// Protect all routes below
router.use(protect);
router.use(restrictTo('ADMIN', 'SUPERUSER'));

// Dashboard Route
router.get('/dashboard-stats', getDashboardStats);

// Course Routes
router.post('/courses', createCourse);
router.get('/courses', getAllCourses);
router.put('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);
router.post('/courses/:id/clone-exams', cloneCourseExams);

// Exam Routes
router.post('/exams', createExam);
router.get('/exams', getAllExams);
router.put('/exams/:id', updateExam);
router.delete('/exams/:id', deleteExam);
router.get('/exams/:id', getExam);
router.post('/exams/:id/clone', cloneExam);
router.get('/exams/:examId/results', getExamResults);
router.get('/registrations/:id', getRegistrationDetails);

// Question Routes
router.post('/exams/:examId/questions', addQuestion);
router.get('/exams/:examId/questions', getExamQuestions);
router.put('/questions/:id', updateQuestion);
router.delete('/questions/:id', deleteQuestion);
router.delete('/exams/:examId/questions', deleteAllQuestions);
router.post('/exams/:examId/import-questions', upload.single('file'), bulkImportQuestions);

// Audit Log Routes
router.get('/audit-logs', getAllAuditLogs);

// Candidate Routes
router.get('/candidates', getAllCandidates);
router.post('/candidates', addCandidate);
router.put('/candidates/:id', updateCandidate);
router.delete('/candidates/:id', deleteCandidate);
router.post('/candidates/:id/enroll', registerCandidateForExam);
router.delete('/candidates/:id/enroll', removeCandidateFromExam);
router.get('/exams/:examId/candidates', getCandidatesForExam);
router.post('/candidates/import', upload.single('file'), bulkImportCandidates);

// Proctor Routes
router.get('/proctors', getAllProctors);
router.post('/proctors', addProctor);
router.put('/proctors/:id', updateProctor);
router.delete('/proctors/:id', deleteProctor);

// Room Routes
router.get('/rooms', getAllRooms);
router.post('/rooms', createRoom);
router.put('/rooms/:id', updateRoom);
router.delete('/rooms/:id', deleteRoom);
router.get('/rooms/:id/report', getRoomReport);

export default router;
