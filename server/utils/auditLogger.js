import AuditLog from "../models/auditLog.models.js";

/**
 * Logs an administrative action to the database.
 * 
 * @param {Object} params
 * @param {string} params.action - The type of action (CREATE, UPDATE, DELETE).
 * @param {string} params.performedBy - The ID of the user performing the action.
 * @param {string} params.targetType - The type of target (e.g., 'Course').
 * @param {string} params.targetId - The ID of the target document.
 * @param {Object} [params.details] - Additional details about the action or changes.
 * @param {string} [params.ipAddress] - The IP address of the user.
 * @param {string} [params.userAgent] - The user agent string.
 */
const auditLogger = async ({
    action,
    performedBy,
    targetType,
    targetId,
    details = {},
    ipAddress,
    userAgent
}) => {
    try {
        await AuditLog.create({
            action,
            performedBy,
            targetType,
            targetId,
            details,
            ipAddress,
            userAgent
        });
    } catch (error) {
        // Silently fail logging to avoid breaking the main request
        console.error("Audit Logging Error:", error);
    }
};

export default auditLogger;
