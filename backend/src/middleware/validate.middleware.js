/**
 * Creates Express middleware that validates and sanitizes req.body against a Joi schema.
 * @param {import("joi").ObjectSchema} schema Joi object validation schema.
 * @returns {import("express").RequestHandler} Express middleware handler.
 */
export const validate = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body || {}, {
            abortEarly: false, // Collect all validation issues together
            stripUnknown: true, // Remove unexpected fields
        });

        if (error) {
            const errors = error.details.map((err) => err.message);
            return res.status(400).json({
                success: false,
                message: errors[0],
                errors,
            });
        }

        req.body = value; // Store sanitized payload

        next();
    };
};
