import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.resolve(__dirname, "../../uploads");

// Ensure uploads directory exists regardless of process working directory
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const mime = typeof file.mimetype === "string" ? file.mimetype.toLowerCase() : "";
    const rawExt = path.extname(file.originalname || "").toLowerCase();
    const ext = MIME_TO_EXT[mime] || rawExt || ".img";
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const mime = typeof file.mimetype === "string" ? file.mimetype.toLowerCase() : "";
  if (ALLOWED_MIME_TYPES.has(mime)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPEG, PNG, WebP, or GIF image files are allowed"), false);
  }
};

/** Multer middleware configured for validated profile image uploads up to 5MB. */
const upload = multer({
  storage,
  limits: {
    fileSize: MAX_PROFILE_IMAGE_BYTES,
  },
  fileFilter,
});

export default upload;
