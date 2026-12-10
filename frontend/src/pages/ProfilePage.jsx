import { useEffect, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Camera, Mail, User } from "lucide-react";
import toast from "react-hot-toast";
import { useShallow } from "zustand/react/shallow";
import { IMAGE_ACCEPT_TYPES } from "../constants";
import { validateImageFile } from "../lib/utils";

/** User profile page displaying account metadata and avatar upload controls. */
const ProfilePage = () => {
  const { authUser, isUpdatingProfile, updateProfile, isSocketConnected } = useAuthStore(
    useShallow((s) => ({
      authUser: s.authUser,
      isUpdatingProfile: s.isUpdatingProfile,
      updateProfile: s.updateProfile,
      isSocketConnected: s.isSocketConnected,
    }))
  );
  const [selectedImg, setSelectedImg] = useState(null);

  useEffect(() => {
    return () => {
      if (selectedImg) {
        URL.revokeObjectURL(selectedImg);
      }
    };
  }, [selectedImg]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast.error(validation.error);
      e.target.value = "";
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedImg(previewUrl);

    const formData = new FormData();
    formData.append("profilePic", file);

    const updated = await updateProfile(formData);
    if (!updated) {
      setSelectedImg(null);
    }
    e.target.value = "";
  };

  return (
    <div className="flex-1 py-6 sm:py-10 min-w-0">
      <div className="max-w-2xl mx-auto px-3 sm:px-4">
        <div className="bg-base-300 rounded-xl p-6 space-y-8 shadow-sm">
          <div className="text-center">
            <h1 className="text-2xl font-semibold">Profile</h1>
            <p className="mt-2 text-base-content/70">Your profile information</p>
          </div>

          {/* avatar upload section */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <img
                src={selectedImg || authUser?.profilePic || "/avatar.png"}
                alt={authUser?.fullName || "Profile"}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/avatar.png";
                }}
                className="size-32 rounded-full object-cover border-4 border-base-100"
              />
              <label
                htmlFor="avatar-upload"
                aria-label="Upload profile photo"
                title="Upload profile photo"
                className={`
                  absolute bottom-0 right-0 
                  bg-base-content hover:scale-105
                  size-10 flex items-center justify-center rounded-full cursor-pointer 
                  transition-all duration-200 shadow-md
                  ${isUpdatingProfile ? "animate-pulse pointer-events-none" : ""}
                `}
              >
                <Camera className="w-5 h-5 text-base-200" />
                <input
                  type="file"
                  id="avatar-upload"
                  className="hidden"
                  accept={IMAGE_ACCEPT_TYPES}
                  onChange={handleImageUpload}
                  disabled={isUpdatingProfile}
                />
              </label>
            </div>
            <p className="text-sm text-base-content/60 text-center">
              {isUpdatingProfile ? "Uploading..." : "Click the camera icon to update your photo"}
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-1.5">
              <div className="text-sm text-base-content/60 flex items-center gap-2">
                <User className="w-4 h-4" />
                Full Name
              </div>
              <p className="px-4 py-2.5 bg-base-200 rounded-lg border border-base-content/15 break-words">
                {authUser?.fullName}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="text-sm text-base-content/60 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email Address
              </div>
              <p className="px-4 py-2.5 bg-base-200 rounded-lg border border-base-content/15 break-all">
                {authUser?.email}
              </p>
            </div>
          </div>

          <div className="mt-6 bg-base-200 rounded-xl p-6">
            <h2 className="text-lg font-medium mb-4">Account Information</h2>
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-base-content/15">
                <span>Member Since</span>
                <span>
                  {authUser?.createdAt
                    ? new Date(authUser.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "N/A"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-base-content/15">
                <span>Realtime Connection</span>
                <span className={`font-medium ${isSocketConnected ? "text-success" : "text-warning"}`}>
                  {isSocketConnected ? "Connected" : "Reconnecting"}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>Account Status</span>
                <span className="text-green-500 font-medium">Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProfilePage;
