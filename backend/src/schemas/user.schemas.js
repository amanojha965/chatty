import Joi from "joi";

export const registerSchema = Joi.object({
    email: Joi.string().trim().lowercase().email().min(5).max(50).required().messages({
        "string.empty": "Email is required",
        "string.email": "Please enter a valid email address",
        "string.min": "Email must be at least 5 characters",
        "string.max": "Email must be at most 50 characters",
    }),

    fullName: Joi.string().trim().min(3).max(30).required().messages({
        "string.empty": "Full name is required",
        "string.min": "Full name must be at least 3 characters",
        "string.max": "Full name must be at most 30 characters",
    }),

    password: Joi.string()
        .min(6)
        .max(20)
        .pattern(new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9\\s])"))
        .required()
        .messages({
            "string.empty": "Password is required",
            "string.min": "Password must be at least 6 characters",
            "string.max": "Password must be at most 20 characters",
            "string.pattern.base":
                "Password must contain uppercase, lowercase, number and special character",
        }),

    profilePic: Joi.string().uri().max(500).optional().allow(""),
});

export const loginSchema = Joi.object({
    email: Joi.string().trim().lowercase().email().min(5).max(50).required().messages({
        "string.empty": "Email is required",
        "string.email": "Please enter a valid email address",
        "string.min": "Email must be at least 5 characters",
        "string.max": "Email must be at most 50 characters",
    }),

    password: Joi.string().min(6).max(20).required().messages({
        "string.empty": "Password is required",
        "string.min": "Password must be at least 6 characters",
        "string.max": "Password must be at most 20 characters",
    }),
});