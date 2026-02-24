import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/user.models.js";

const seedAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        console.log("Connected to MongoDB for seeding...");

        const adminExists = await User.findOne({ role: "ADMIN" });
        if (adminExists) {
            console.log("An admin user already exists. Skipping creation.");
            process.exit(0);
        }

        const admin = await User.create({
            firstName: "System",
            lastName: "Administrator",
            email: "admin@gmail.com",
            password: "password123", // Will be hashed by pre-save hook
            role: "ADMIN",
            dob: new Date("2000-10-07")
        });

        console.log("Admin user created successfully!");
        console.log("Email: admin@gmail.com");
        console.log("Password: adminpassword123");

        process.exit(0);
    } catch (err) {
        console.error("Error seeding admin:", err);
        process.exit(1);
    }
};

seedAdmin();
