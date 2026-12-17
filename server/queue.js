import 'dotenv/config'
import { Queue } from "bullmq";
import Redis from "ioredis";

const connection = new Redis(process.env.REDIS_URI, { maxRetriesPerRequest: null });
const emailQueue = new Queue("emailQueue", {
    connection
});

export default emailQueue;