import Settings from "../models/settings.models.js";

export const getSettings = async (req, res, next) => {
    try {
        let settings = await Settings.findOne();
        if (!settings) {
            settings = await Settings.create({
                brandName: "ProctoredExam",
                logoUrl: "",
                brandColor: "#2563eb",
                theme: "light"
            });
        }
        res.status(200).json({
            success: true,
            settings
        });
    } catch (error) {
        next(error);
    }
};

export const updateSettings = async (req, res, next) => {
    try {
        const { brandName, logoUrl, brandColor, theme } = req.body;
        let settings = await Settings.findOne();

        // If file was uploaded, use the local path as the logoUrl
        let finalLogoUrl = logoUrl;
        if (req.file) {
            const baseUrl = `${req.protocol}://${req.get('host')}`;
            finalLogoUrl = `${baseUrl}/uploads/${req.file.filename}`;
        }

        if (!settings) {
            settings = await Settings.create({
                brandName: brandName || "ProctoredExam",
                logoUrl: finalLogoUrl || "",
                brandColor: brandColor || "#2563eb",
                theme: theme || "light"
            });
        } else {
            settings.brandName = brandName || settings.brandName;
            settings.brandColor = brandColor || settings.brandColor;
            settings.theme = theme || settings.theme;
            // Only update logoUrl if provided as URL or if a new file was uploaded
            if (finalLogoUrl !== undefined || req.file) {
                settings.logoUrl = finalLogoUrl;
            }
            await settings.save();
        }

        res.status(200).json({
            success: true,
            message: "Settings updated successfully",
            settings
        });
    } catch (error) {
        next(error);
    }
};
