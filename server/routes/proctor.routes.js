import express from "express";
import { getMyRooms, getMyCompletedRooms, getProctorStats, getRoomDetails, flagCandidate, terminateCandidate, resolveAlert, resolveAllRoomAlerts } from "../controllers/proctor.controller.js";
import { protect, restrictTo } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protect);
router.use(restrictTo('PROCTOR'));

router.get('/my-rooms', getMyRooms);
router.get('/my-rooms/completed', getMyCompletedRooms);
router.get('/stats', getProctorStats);
router.get('/room/:id', getRoomDetails);
router.patch('/alerts/:alertId/resolve', resolveAlert);
router.post('/room/:id/resolve-all', resolveAllRoomAlerts);
router.post('/candidate/:registrationId/flag', flagCandidate);
router.post('/candidate/:registrationId/terminate', terminateCandidate);

export default router;
