import { useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Check, Circle, Eye, EyeOff, Loader2, Lock, Mail, MessageSquare, User } from "lucide-react";
import { Link } from "react-router-dom";

import AuthImagePattern from "../components/AuthImagePattern";
import toast from "react-hot-toast";
import { useShallow } from "zustand/react/shallow";

/** Registration page with client-side validation and live password criteria guidance. */
const SignUpPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState({ fullName: "", email: "", password: "" });

  const { signup, isSigningUp } = useAuthStore(
    useShallow((s) => ({ signup: s.signup, isSigningUp: s.isSigningUp }))
  );

  const validateForm = () => {
    const trimmedName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();
    const nextErrors = { fullName: "", email: "", password: "" };

    if (!trimmedName) {
      nextErrors.fullName = "Full name is required";
    } else if (trimmedName.length < 3) {
      nextErrors.fullName = "Full name must be at least 3 characters";
    }

    if (!trimmedEmail) {
      nextErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      nextErrors.email = "Invalid email format";
    }

    if (!formData.password) {
      nextErrors.password = "Password is required";
    } else if (formData.password.length < 6 || formData.password.length > 20) {
      nextErrors.password = "Password must be between 6 and 20 characters";
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{6,20}$/.test(formData.password)) {
      nextErrors.password = "Password must contain uppercase, lowercase, number and special character";
    }

    setFieldErrors(nextErrors);
    const firstError = nextErrors.fullName || nextErrors.email || nextErrors.password;
    if (firstError) {
      toast.error(firstError);
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    await signup({
      fullName: formData.fullName.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
    });
  };

  return (
    <div className="flex-1 grid lg:grid-cols-2 min-w-0">
      {/* left side */}
      <div className="flex flex-col justify-center items-center p-4 sm:p-12 min-w-0">
        <div className="w-full max-w-md space-y-8">
          {/* LOGO */}
          <div className="text-center mb-8">
            <div className="flex flex-col items-center gap-2 group">
              <div
                className="size-12 rounded-xl bg-primary/10 flex items-center justify-center 
              group-hover:bg-primary/20 transition-colors"
              >
                <MessageSquare className="size-6 text-primary" />
              </div>
              <h1 className="text-2xl font-bold mt-2">Create Account</h1>
              <p className="text-base-content/60">Get started with your free account</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="form-control">
              <label className="label" htmlFor="signup-fullname">
                <span className="label-text font-medium">Full Name</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="size-5 text-base-content/40" />
                </div>
                <input
                  id="signup-fullname"
                  type="text"
                  autoComplete="name"
                  autoFocus
                  disabled={isSigningUp}
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={fieldErrors.fullName ? "signup-fullname-error" : undefined}
                  className={`input input-bordered w-full pl-10 ${fieldErrors.fullName ? "input-error" : ""}`}
                  maxLength={30}
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={(e) => {
                    setFormData({ ...formData, fullName: e.target.value });
                    if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: "" }));
                  }}
                />
              </div>
              {fieldErrors.fullName && (
                <p id="signup-fullname-error" className="text-xs text-error mt-1">
                  {fieldErrors.fullName}
                </p>
              )}
              <p className="text-xs text-base-content/60 mt-1">
                {formData.fullName.length}/30 characters
              </p>
            </div>

            <div className="form-control">
              <label className="label" htmlFor="signup-email">
                <span className="label-text font-medium">Email</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="size-5 text-base-content/40" />
                </div>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  disabled={isSigningUp}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
                  className={`input input-bordered w-full pl-10 ${fieldErrors.email ? "input-error" : ""}`}
                  maxLength={50}
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value.toLowerCase() });
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
                  }}
                />
              </div>
              {fieldErrors.email && (
                <p id="signup-email-error" className="text-xs text-error mt-1">
                  {fieldErrors.email}
                </p>
              )}
              <p className="text-xs text-base-content/60 mt-1">
                {formData.email.length}/50 characters
              </p>
            </div>

            <div className="form-control">
              <label className="label" htmlFor="signup-password">
                <span className="label-text font-medium">Password</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="size-5 text-base-content/40" />
                </div>
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  disabled={isSigningUp}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "signup-password-error" : undefined}
                  className={`input input-bordered w-full pl-10 pr-11 ${fieldErrors.password ? "input-error" : ""}`}
                  maxLength={20}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => {
                    setFormData({ ...formData, password: e.target.value });
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
                  }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 w-11 flex items-center justify-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="size-5 text-base-content/40" />
                  ) : (
                    <Eye className="size-5 text-base-content/40" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="signup-password-error" className="text-xs text-error mt-1">
                  {fieldErrors.password}
                </p>
              )}
              <div className="text-xs text-base-content/60 mt-1.5 space-y-1">
                <p>{formData.password.length}/20 characters</p>
                {formData.password.length > 0 ? (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-0.5">
                    {[
                      { label: "6-20 characters", met: formData.password.length >= 6 && formData.password.length <= 20 },
                      { label: "Uppercase letter", met: /[A-Z]/.test(formData.password) },
                      { label: "Lowercase letter", met: /[a-z]/.test(formData.password) },
                      { label: "Number", met: /\d/.test(formData.password) },
                      { label: "Special character", met: /[^A-Za-z0-9\s]/.test(formData.password) },
                    ].map((rule) => (
                      <li
                        key={rule.label}
                        className={`flex items-center gap-1 ${rule.met ? "text-success" : "text-base-content/50"}`}
                      >
                        {rule.met ? <Check className="size-3 shrink-0" /> : <Circle className="size-2.5 shrink-0" />}
                        <span>{rule.label}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Must include uppercase, lowercase, number, and special character.</p>
                )}
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={isSigningUp}>
              {isSigningUp ? (
                <>
                  <Loader2 className="size-5 animate-spin" />
                  Loading...
                </>
              ) : (
                "Create Account"
              )}
            </button>
          </form>

          <div className="text-center">
            <p className="text-base-content/60">
              Already have an account?{" "}
              <Link to="/login" className="link link-primary">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* right side */}

      <AuthImagePattern
        title="Join our community"
        subtitle="Connect with friends, share moments, and stay in touch with your loved ones."
      />
    </div>
  );
};
export default SignUpPage;
