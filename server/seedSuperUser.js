import "dotenv/config";
import mongoose from "mongoose";
import User from "./models/user.models.js";

const seedSuperUser = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL);
        console.log("Connected to MongoDB for seeding superuser...");

        const superUserExists = await User.findOne({ role: "SUPERUSER" });
        if (superUserExists) {
            console.log("A superuser already exists. Skipping creation.");
            process.exit(0);
        }

        const superUser = await User.create({
            firstName: "Global",
            lastName: "Superuser",
            email: "superuser@gmail.com",
            password: "superpassword123",
            role: "SUPERUSER",
            dob: new Date("1990-01-01")
        });

        console.log("Superuser created successfully!");
        console.log("Email: superuser@gmail.com");
        console.log("Password: superpassword123");

        process.exit(0);
    } catch (err) {
        console.error("Error seeding superuser:", err);
        process.exit(1);
    }
};

seedSuperUser();
