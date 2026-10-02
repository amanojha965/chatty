import Joi from "joi";

export const MIN_NAME_LENGTH = 3;
export const MAX_NAME_LENGTH = 30;
export const MIN_EMAIL_LENGTH = 5;
export const MAX_EMAIL_LENGTH = 50;
export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_LENGTH = 20;

/** Joi validation schema for user registration requests. */
export const registerSchema = Joi.object({
    email: Joi.string()
        .trim()
        .lowercase()
        .email()
        .min(MIN_EMAIL_LENGTH)
        .max(MAX_EMAIL_LENGTH)
        .required()
        .messages({
            "any.required": "Email is required",
            "string.empty": "Email is required",
            "string.email": "Please enter a valid email address",
            "string.min": `Email must be at least ${MIN_EMAIL_LENGTH} characters`,
            "string.max": `Email must be at most ${MAX_EMAIL_LENGTH} characters`,
        }),

    fullName: Joi.string()
        .trim()
        .min(MIN_NAME_LENGTH)
        .max(MAX_NAME_LENGTH)
        .required()
        .messages({
            "any.required": "Full name is required",
            "string.empty": "Full name is required",
            "string.min": `Full name must be at least ${MIN_NAME_LENGTH} characters`,
            "string.max": `Full name must be at most ${MAX_NAME_LENGTH} characters`,
        }),

    password: Joi.string()
        .min(MIN_PASSWORD_LENGTH)
        .max(MAX_PASSWORD_LENGTH)
        .pattern(new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9\\s])"))
        .required()
        .messages({
            "any.required": "Password is required",
            "string.empty": "Password is required",
            "string.min": `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
            "string.max": `Password must be at most ${MAX_PASSWORD_LENGTH} characters`,
            "string.pattern.base":
                "Password must contain uppercase, lowercase, number and special character",
        }),

    profilePic: Joi.string().uri().max(500).optional().allow(""),
});

/** Joi validation schema for user login requests. */
export const loginSchema = Joi.object({
    email: Joi.string()
        .trim()
        .lowercase()
        .email()
        .min(MIN_EMAIL_LENGTH)
        .max(MAX_EMAIL_LENGTH)
        .required()
        .messages({
            "any.required": "Email is required",
            "string.empty": "Email is required",
            "string.email": "Please enter a valid email address",
            "string.min": `Email must be at least ${MIN_EMAIL_LENGTH} characters`,
            "string.max": `Email must be at most ${MAX_EMAIL_LENGTH} characters`,
        }),

    password: Joi.string().min(MIN_PASSWORD_LENGTH).max(MAX_PASSWORD_LENGTH).required().messages({
        "any.required": "Password is required",
        "string.empty": "Password is required",
        "string.min": `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
        "string.max": `Password must be at most ${MAX_PASSWORD_LENGTH} characters`,
    }),
});
