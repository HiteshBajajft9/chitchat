import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: { 
      type: String, 
      required: true, 
      unique: true 
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true, // store emails in lowercase so "A@x.com" and "a@x.com" are the same account
      trim: true,
    },
    password: { 
      type: String, 
      required: true 
    },
    profilePicture: { 
      type: String,
      default: ""
    },
  },
  { timestamps: true } //createdAt & updatedAt
);

const User = mongoose.model("User", userSchema);

export default User; 