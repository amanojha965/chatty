import { generateToken, getCookieOptions } from "../lib/utils.js";
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import cloudinary, { isCloudinaryConfigured } from "../lib/cloudinary.js";
import fs from "fs/promises";

const serializeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  profilePic: user.profilePic,
  createdAt: user.createdAt,
});

/** Registers a new user account, hashes the password, and issues a JWT cookie. */
export const signup = async (req, res) => {
  let { fullName, email, password } = req.body;

  try {
    fullName = typeof fullName === "string" ? fullName.trim() : "";
    email = typeof email === "string" ? email.toLowerCase().trim() : "";

    if (!fullName || !email || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({ email });

    if (user) return res.status(400).json({ message: "Email already exists" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName,
      email,
      password: hashedPassword,
    });

    await newUser.save();
    generateToken(newUser._id, res);

    res.status(201).json(serializeUser(newUser));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Email already exists" });
    }
    console.error("Error in signup controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

/** Authenticates user credentials and issues an HttpOnly JWT cookie. */
export const login = async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.toLowerCase().trim() : "";
  const password = req.body?.password;

  try {
    if (!email || typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    generateToken(user._id, res);

    res.status(200).json(serializeUser(user));
  } catch (error) {
    console.error("Error in login controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

/** Clears the active authentication cookie to sign the user out. */
export const logout = (req, res) => {
  try {
    res.clearCookie("jwt", getCookieOptions(req));
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Error in logout controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

/** Uploads an updated avatar image to Cloudinary and cleans up the local temp file. */
export const updateProfile = async (req, res) => {
  const filePath = req.file?.path;
  try {
    const userId = req.user._id;

    if (!req.file) {
      return res.status(400).json({ message: "Profile pic is required" });
    }

    if (!isCloudinaryConfigured()) {
      return res.status(503).json({ message: "Image upload service is not configured" });
    }

    const uploadResponse = await cloudinary.uploader.upload(filePath, {
      folder: "chatty/profiles",
      resource_type: "image",
    });

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePic: uploadResponse.secure_url },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Error in update profile controller:", error.message);
    res.status(500).json({ message: "Failed to upload profile image" });
  } finally {
    if (filePath) {
      await fs.unlink(filePath).catch(() => {});
    }
  }
};

/** Returns the authenticated user attached by protectRoute middleware. */
export const checkAuth = (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    res.status(200).json(req.user);
  } catch (error) {
    console.error("Error in checkAuth controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
