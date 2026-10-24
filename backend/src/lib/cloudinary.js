import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, "../../.env");

const result = dotenv.config({ path: envPath });

// testing for api key load or not 
// console.log("ENV file path:", envPath);
// console.log("Dotenv error:", result.error?.message || "None");
console.log("Cloudinary API key loaded:", !!process.env.CLOUDINARY_API_KEY);
// console.log("Cloudinary credentials status:", {
//   cloudName: Boolean(process.env.CLOUDINARY_CLOUD_NAME),
//   apiKey: Boolean(process.env.CLOUDINARY_API_KEY),
//   apiSecret: Boolean(process.env.CLOUDINARY_API_SECRET),
// });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;