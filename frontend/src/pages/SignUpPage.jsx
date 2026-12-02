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

  const { signup, isSigningUp } = useAuthStore(
    useShallow((s) => ({ signup: s.signup, isSigningUp: s.isSigningUp }))
  );

  const validateForm = () => {
    const trimmedName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedName) {
      toast.error("Full name is required");
      return false;
    }
    if (trimmedName.length < 3) {
      toast.error("Full name must be at least 3 characters");
      return false;
    }
    if (!trimmedEmail) {
      toast.error("Email is required");
      return false;
    }
    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      toast.error("Invalid email format");
      return false;
    }
    if (!formData.password) {
      toast.error("Password is required");
      return false;
    }

    if (formData.password.length < 6 || formData.password.length > 20) {
      toast.error("Password must be between 6 and 20 characters");
      return false;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{6,20}$/.test(formData.password)) {
      toast.error("Password must contain uppercase, lowercase, number and special character");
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
    <div className="min-h-screen pt-16 grid lg:grid-cols-2">
      {/* left side */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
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
                  className="input input-bordered w-full pl-10"
                  maxLength={30}
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                />
              </div>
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
                  className="input input-bordered w-full pl-10"
                  maxLength={50}
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value.toLowerCase() })}
                />
              </div>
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
                  className="input input-bordered w-full pl-10 pr-10"
                  maxLength={20}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="size-5 text-base-content/40" />
                  ) : (
                    <Eye className="size-5 text-base-content/40" />
                  )}
                </button>
              </div>
              <div className="text-xs text-base-content/60 mt-1.5 space-y-1">
                <p>{formData.password.length}/20 characters</p>
                {formData.password.length > 0 ? (
                  <ul className="grid grid-cols-2 gap-1 pt-0.5">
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
