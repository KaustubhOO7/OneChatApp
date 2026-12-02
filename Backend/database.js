import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(import.meta.dirname, "./.env") });

const DB = process.env.DATABASE.replace(
  "<db_password>",
  process.env.DATABASE_PASSWORD,
);

let timeout = null;

export const connectDB = async () => {
  try {
    await mongoose.connect(DB);

    console.log("Database Connected!");

    if (timeout) {
      clearTimeout(timeout);
      timeout = null;
    }
    return true;
  } catch (err) {
    console.log(err.message);

    if (!timeout) {
      timeout = setTimeout(async () => {
        timeout = null;
        await connectDB();
      }, 5000);
    }

    return false;
  }
};

const userSchema = new mongoose.Schema({
  name: String,
  email: {
    type: String,
    required: [true, "User must have a valid email address"],
    unique: true,
  },
  password: {
    type: String,
    required: [true, "User must have a valid password"],
  },
  contacts: {
    type: Array,
  },
  imageId: String,
});

const messageSchema = new mongoose.Schema({
  message: String,
  sender: String,
  receiver: String,
  timestamp: Date,
});

export const User = mongoose.model("User", userSchema);

export const Message = mongoose.model("Message", messageSchema);
