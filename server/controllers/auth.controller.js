import User from "../models/user.models.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import messages from "../utils/messages.js";

const generateTokens = (userId, role) => {
    const accessToken = jwt.sign(
        { userId, role },
        process.env.JWT_SECRET_KEY,
        { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
        { userId },
        process.env.REFRESH_SECRET_KEY,
        { expiresIn: "7d" }
    );

    return { accessToken, refreshToken };
};

const refresh = async (req) => {
    try {
        const { token } = req.body; // Frontend sends refreshToken here

        if (!token) {
            throw new Error("Refresh token required");
        }

        // Verify using the REFRESH secret
        const decoded = jwt.verify(token, process.env.REFRESH_SECRET_KEY);

        // 2. Fetch user to get current role
        const user = await User.findById(decoded.userId);
        if (!user) {
            throw new Error("User belonging to this token no longer exists.");
        }

        if (user.isDeleted || user.isActive === false) {
            throw new Error("This account has been deactivated. Please contact support.");
        }

        // 3. Generate a fresh access token (using same helper as login)
        const { accessToken } = generateTokens(user._id, user.role);

        return { accessToken };
    } catch (err) {
        console.error("Refresh Error:", err);
        throw err;
    }
};


const login = async (req) => {
    try {
        const { email, password } = req.body;

        // 1. Basic Validation
        if (!email || !password) {
            throw new Error(messages.MISSING_FIELDS);
        }

        const cleanEmail = email.toLowerCase().trim();

        // 2. Fetch user (ensure password field is included if your schema hides it by default)
        const user = await User.findOne({ email: cleanEmail }).select("+password");

        // 3. Unified Error Message
        // Checking both at once prevents "Account Enumeration" 
        const isPasswordCorrect = user ? await bcrypt.compare(password, user.password) : false;

        if (!user || !isPasswordCorrect) {
            // Use a generic message so attackers don't know if the email or password was wrong
            throw new Error(messages.INVALID_CREDENTIALS);
        }

        if (user.isDeleted || user.isActive === false) {
            throw new Error("This account has been deactivated. Please contact support.");
        }

        // 4. Update login timestamp (Optional: use findOneAndUpdate to bypass some hooks if needed)
        user.updatedAt = Date.now();
        await user.save();

        // 5. Generate Token
        const { accessToken, refreshToken } = generateTokens(user._id, user.role);

        return {
            message: messages.LOGIN_SUCCESS,
            accessToken,
            refreshToken,
            userId: user._id,
            email: user.email,
            role: user.role,
            theme: user.theme // Include theme in login response
        };

    } catch (err) {
        // Log the actual error for yourself, but throw the message for the client
        console.error("Login Error:", err);
        throw err;
    }
}

const register = async (req) => {
    try {
        const { email, password, firstName, lastName, role } = req.body;
        if (!email || !password || !firstName || !lastName || !role) throw new Error(messages.MISSING_FIELDS);

        // Mongoose handles lowercase/trim via schema options
        const user = await User.create({ email, password, firstName, lastName, role: role || "CANDIDATE" });

        const { accessToken, refreshToken } = generateTokens(user._id, user.role);

        return {
            message: messages.REGISTER_SUCCESS,
            accessToken,
            refreshToken,
            userId: user._id,
            email: user.email,
            role: user.role
        };
    } catch (err) {
        // Mongoose will throw a code 11000 if email is duplicate
        if (err.code === 11000) throw new Error(messages.USER_ALREADY_EXISTS);
        throw err;
    }
}

const updateTheme = async (req) => {
    try {
        const { theme } = req.body;
        if (!['light', 'dark'].includes(theme)) {
            throw new Error("Invalid theme selection");
        }

        const user = await User.findById(req.userId);
        if (!user) {
            throw new Error("User not found");
        }

        user.theme = theme;
        await user.save();

        return { success: true, theme: user.theme };
    } catch (err) {
        console.error("Theme Update Error:", err);
        throw err;
    }
};

export default {
    login,
    register,
    refresh,
    updateTheme
};