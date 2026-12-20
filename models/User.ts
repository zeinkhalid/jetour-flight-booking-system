import mongoose, { Schema, models } from "mongoose";

export const USER_ROLES = ["passenger", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

const UserSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    // Strictly controlled server-side. Public registration always creates "passenger".
    role: {
      type: String,
      enum: USER_ROLES,
      default: "passenger",
      required: true,
    },

    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

const User = models.User || mongoose.model("User", UserSchema);

export default User;
