import 'dotenv/config'
import { Worker } from "bullmq";
import sendEmail from "./lib/sendEmail.js";
import Redis from "ioredis";

const connection = new Redis(process.env.REDIS_URI, { maxRetriesPerRequest: null });
const worker = new Worker("emailQueue", async (job) => {
    const email = job.data.email;
    await sendEmail(email);
    console.log("email job completed");
}, { connection })