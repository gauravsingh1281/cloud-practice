import 'dotenv/config'
import express from "express";
import mongoose from "mongoose";
import User from './model/user.model.js';
import Redis from "ioredis";
import rateLimiter from './middleware/rateLimiter.js';
import emailQueue from './queue.js';
const app = express();
const port = process.env.PORT || 4000;

export const redis = new Redis(process.env.REDIS_URI);

const connectDB = async () => {
    try {
        const connectedDb = await mongoose.connect(process.env.MONGODB_URI);
        console.log(`Mongodb connected at ${connectedDb.connection.host}`);
    } catch (error) {
        console.log(`Mongodb failed to connect ${error}`)
    }

}
connectDB();

app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        message: `Hello from redis ${port}- ${process.env.SERVER_NAME
            }`
    });
})

app.post("/create", async (req, res) => {
    const { name, email, password } = req.body;
    const user = await User.create({ name, email, password });
    await redis.del("userData") // clear chache
    await emailQueue.add("sendEmail", { email });
    res.status(201).json({ message: "User Successfully created", data: user });
})

app.get("/user", async (req, res) => {
    const users = await User.find({});
    res.status(200).json({ message: "User data fetched successfully", data: users })
})

app.get("/redis-user", async (req, res) => {
    const cached = await redis.get("usersData");
    if (cached) {
        const parsedCached = JSON.parse(cached);
        return res.status(200).json({ message: "User data fetched successfully from redis", data: parsedCached })
    }
    const users = await User.find({});
    await redis.set("usersData", JSON.stringify(users));
    res.status(200).json({ message: "User data fetched successfully", data: users })
});

app.post("/send-otp", async (req, res) => {
    try {
        const { email } = req.body;

        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        await redis.set(`otp:${email}`, otp, "EX", 60);

        return res.status(201).json({ otp });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Failed to generate OTP" });
    }
});

app.post("/verify-otp", async (req, res) => {
    try {
        const { email, otp } = req.body;

        const sentOtp = await redis.get(`otp:${email}`);

        if (!sentOtp) {
            return res.status(400).json({
                message: "OTP expired or not found",
            });
        }

        if (otp !== sentOtp) {
            return res.status(400).json({
                message: "Invalid OTP",
            });
        }

        // Delete OTP after successful verification
        await redis.del(`otp:${email}`);

        return res.status(200).json({
            message: `otp verified ${sentOtp} === ${otp}`,
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
});


app.listen(port, () => {
    console.log("Server started listening on port", port);
})