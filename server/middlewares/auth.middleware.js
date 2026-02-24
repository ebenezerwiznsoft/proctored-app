import jwt from "jsonwebtoken";
import User from "../models/user.models.js";
import AppError from "../utils/appError.js";
import httpStatus from "../utils/httpStatus.js";
import catchAsync from "../utils/catchAsync.js";

/**
 * Middleware to protect routes and verify the JWT access token.
 */
export const protect = catchAsync(async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    }

    console.log("Protect Middleware - Token found:", !!token);

    if (!token) {
        return next(new AppError("Not authorized to access this route", httpStatus.UNAUTHORIZED));
    }

    // 1. Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    // 2. Check if user still exists
    const currentUser = await User.findById(decoded.userId);
    if (!currentUser) {
        return next(new AppError("The user belonging to this token no longer exists.", httpStatus.UNAUTHORIZED));
    }

    // GRANT ACCESS TO PROTECTED ROUTE
    req.user = currentUser;
    next();
});

/**
 * Middleware to restrict access to specific roles.
 * Must be used after protected middleware.
 * 
 * @param  {...string} roles - The roles allowed to access the route.
 */
export const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return next(new AppError("You do not have permission to perform this action", httpStatus.FORBIDDEN));
        }
        next();
    };
};
