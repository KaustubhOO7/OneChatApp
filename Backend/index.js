import express from "express";
import jwt from "jsonwebtoken";
import cors from "cors";
import cookieParser from "cookie-parser";
import { connectDB, User, Message } from "./database.js";
import { Server } from "socket.io";
import bcrypt from "bcrypt";
import { client } from "./redis.js";
import { sendCustomEmail } from "./mail.js";
import { imageResize, uploadImageAsync } from "./multer.js";
import { deleteImage, getImage, saveImage } from "./r2storage.js";
import FRONTEND_URL from "./script.js";

const app = express();
const db = await connectDB(); // DB Connection

app.use(express.json()); // this to parse every response in JSON coming from FE in String
app.use(
  cors({
    origin: `${FRONTEND_URL}`, //If we want to access cookies then need to set credentials true
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  }),
);
app.use(cookieParser()); // this is to access cookies via request object in middleware function

const server = app.listen(8080, () => {
  console.log("Connected to Server.....");
});

//Appplying CORS on socket connection

const io = new Server(server, {
  cors: {
    origin: `${FRONTEND_URL}`,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
  },
});

//Verification of user before reaching connection
// const userMap = new Map();

io.use(async (socket, next) => {
  try {
    const cookies = socket.handshake.headers.cookie;

    if (!cookies) {
      return next(new Error("UNAUTHORIZED : Cookie not found"));
    }

    const accessToken = cookies
      .split(";")
      .find((cookie) => cookie.includes("access"));
    const token = accessToken?.split("=")[1];

    if (!accessToken) {
      return next(new Error("UNAUTHORIZED : Access Token error"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    socket.userId = decoded.email;

    next();
  } catch (error) {
    return next(new Error("JWT_TOKEN_EXPIRED"));
  }
});

//Socket.io Connection--------------------------------------------------------------------------

io.on("connection", async (socket) => {
  console.log(socket.userId, " is connected with ", socket.id);

  await client.set(`socket:${socket.userId}`, socket.id, {
    EX: 86400,
  });

  //Telling Current User which of user's contacts are already online
  const me = await User.findOne({
    email: socket.userId,
  });

  for (const contact of me.contacts) {
    const keyExists = await client.exists(`socket:${contact.email}`);
    if (keyExists === 1) {
      io.to(socket.id).emit("presence_changed", contact.email);
    }
  }

  //Telling everyone in Contact that current user is online
  const users = await User.find({ "contacts.email": socket.userId });

  for (let user of users) {
    const socketId = await client.get(`socket:${user.email}`);

    if (socketId) {
      io.to(socketId).emit("presence_changed", socket.userId);
    }
  }

  //Private Message
  socket.on("private_message", async ({ receiverId, message, timestamp }) => {
    const receiverSocketID = await client.get(`socket:${receiverId}`);

    const receiver = await Message.create({
      message,
      sender: socket.userId,
      receiver: receiverId,
      timestamp,
    });

    socket.to(receiverSocketID).emit("receive_message", {
      message,
      receiverId,
      senderId: socket.userId,
      timestamp,
    });
  });

  //Typing Indicator
  socket.on("typing_sender", async ({ receiverId }) => {
    const receiverSocketID = await client.get(`socket:${receiverId}`);

    if (!receiverSocketID) return;

    socket.to(receiverSocketID).emit("typing_receiver", {
      senderId: socket.userId,
    });
  });

  //When Component Unmounts then user disconnects
  socket.on("disconnect", async () => {
    const updatedUsers = await User.find({ "contacts.email": socket.userId });

    for (const user of updatedUsers) {
      const socketId = await client.get(`socket:${user.email}`);
      if (socketId) {
        io.to(socketId).emit("remove_presence", socket.userId);
      }
    }

    const currentSocket = await client.get(`socket:${socket.userId}`);
    console.log("In redis", currentSocket);
    console.log("Current Socket", socket.id);

    if (currentSocket === socket.id) {
      await client.del(`socket:${socket.userId}`);
      console.log("Deleted:", socket.userId, " from redis");
    } else {
      console.log("Not deleting, new socket already connected.");
    }
  });
});

//Routes ----------------------------------------------------------------------------------------

//lightweight route for uptimerobot
app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

//Verifying the Session
app.get("/session", async (req, res) => {
  try {
    const accessToken = req.cookies.access_Token;

    if (!accessToken) {
      return res.status(200).json({
        isAuthenticated: false,
        message: "Authentication required. No access found.",
      });
    }
    //Token verification
    const verifyAccessToken = jwt.verify(accessToken, process.env.JWT_SECRET);

    const verifyUUID = await client.get(`session:${verifyAccessToken.email}`);

    if (verifyAccessToken.uuid === verifyUUID) {
      return res.status(200).json({
        isAuthenticated: true,
      });
    } else {
      return res.status(400).json({
        message: "Session not found",
        isAuthenticated: false,
      });
    }
  } catch (error) {
    if (error.name !== "TokenExpiredError") {
      return res.status(401).json({
        message: "Unexpected Error",
        isAuthenticated: false,
      });
    }
  }

  try {
    //Trying refresh Token
    const extractRefreshToken = req.cookies.refresh_Token;
    if (!extractRefreshToken) {
      return res.status(200).json({
        isAuthenticated: false,
        message: "Authentication required. No refresh token found.",
      });
    }
    //refreshToken verification
    const verifyRefreshToken = jwt.verify(
      extractRefreshToken,
      process.env.JWT_SECRET,
    );

    const verifyUUID = await client.get(`session:${verifyRefreshToken.email}`);

    if (verifyRefreshToken.uuid === verifyUUID) {
      //New access Token generating
      const accessToken = jwt.sign(
        { email: verifyRefreshToken.email, uuid: verifyUUID },
        process.env.JWT_SECRET,
        {
          expiresIn: "1h",
        },
      );

      res.cookie("access_Token", accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: "None",
        path: "/",
      });

      return res.status(200).json({
        status: "200",
        message: "Access Token generated with the help of Refresh token",
        isAuthenticated: true,
      });
    }

    res.clearCookie("access_Token");
    res.clearCookie("refresh_Token");

    return res.status(401).json({
      isAuthenticated: false,
      message: "Session expired or replaced.",
    });
  } catch (error) {
    res.clearCookie("access_Token");
    res.clearCookie("refresh_Token");
    return res.status(401).json({
      status: "401",
      message: "Both the Tokens expired, kindly login again",
      isAuthenticated: false,
    });
  }
});

//Logging In User
app.post("/login", async (req, res) => {
  if (db) {
    try {
      const { email, password } = req?.body;

      const user = await User.findOne({ email });
      if (!user) {
        return res.status(404).json({
          status: "404",
          message: "User not found !",
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        return res.status(401).json({
          message: "Invalid Password",
        });
      }

      // Random Session ID
      const uuid = crypto.randomUUID();

      const created = await client.set(`session:${email}`, uuid, {
        NX: true,
        EX: 86400,
      });

      if (created === null) {
        return res.status(409).json({
          duplicateUser: true,
        });
      }

      //creating JWT token
      const accessToken = jwt.sign({ email, uuid }, process.env.JWT_SECRET, {
        expiresIn: "1h",
      });
      res.cookie("access_Token", accessToken, {
        httpOnly: true,
        secure: true,
        sameSite: "None",
        path: "/",
      });

      //creating refresh token
      const refreshToken = jwt.sign({ email, uuid }, process.env.JWT_SECRET, {
        expiresIn: "1d",
      });
      res.cookie("refresh_Token", refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "None",
        path: "/",
      });

      return res.status(200).json({ status: "200", message: "success" });
    } catch (error) {
      return res.status(400).json({
        status: "400",
        message: error.message,
      });
    }
  } else {
    return res.status(500).json({
      status: "500",
      message: "Cannot able to connect to DB",
    });
  }
});

//New Login in case of Session Lock
app.post("/newLogin", async (req, res) => {
  try {
    const { email, password } = req?.body;

    const socketId = await client.get(`socket:${email}`);

    console.log("Old Socket id", socketId);

    if (socketId) {
      io.to(socketId).emit("force_logout");
    }

    //session ID
    const uuid = crypto.randomUUID();

    await client.set(`session:${email}`, uuid, {
      XX: true,
      EX: 86400,
    });

    const accessToken = jwt.sign({ email, uuid }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.cookie("access_Token", accessToken, {
      httpOnly: true,
      secure: true,
      sameSite: "None",
      path: "/",
    });

    //creating refresh token
    const refreshToken = jwt.sign({ email, uuid }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    res.cookie("refresh_Token", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "None",
      path: "/",
    });

    return res.status(200).json({ status: "200", message: "success" });
  } catch (error) {
    console.log("New Login error", error.message);
  }
});

//Verifying Email
app.post("/verifyEmail", async (req, res) => {
  try {
    const { email } = req?.body;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        status: "409",
        message: "User already exists !",
      });
    }

    const mailResponse = await sendCustomEmail(email);
    if (!mailResponse) {
      return res.status(404).json({
        status: "404",
        message: "Could not able to send OTP !",
      });
    }

    return res.status(200).json({
      status: "200",
      message: "OTP Sent, Verify your Email !",
    });
  } catch (error) {
    return res.status(400).json({
      status: "400",
      message: error.message,
    });
  }
});

//Creating User
app.post("/create", async (req, res) => {
  try {
    const { name, email, otp, password } = req.body;
    const validateOtp = await client.get(`email:${email}`);
    if (otp !== validateOtp) {
      return res.status(422).json({
        status: "422",
        message: "Incorrect OTP !",
      });
    }
    const hashedPassword = await bcrypt.hash(password, 12);
    const response = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    return res.status(200).json({
      status: "200",
      message: "Account Created Successfully !",
    });
  } catch (error) {
    return res.status(500).json({
      status: "500",
      message: error.message,
    });
  }
});

//User Details endpoint
app.get("/me", async (req, res) => {
  try {
    const accessToken = req.cookies.access_Token;
    const user = jwt.verify(accessToken, process.env.JWT_SECRET);

    const cachedUser = await client.exists(`me:${user.email}`);

    if (cachedUser) {
      const cachedUserData = await client.get(`me:${user.email}`);
      const data = JSON.parse(cachedUserData);
      return res.status(200).json({
        email: data.email,
        name: data.name,
        contacts: data.contacts,
        imageId: data.imageId,
      });
    }

    const userData = await User.findOne({ email: user.email });

    const contactsWithImages = await User.find({
      $and: [
        { "contacts.email": user.email },
        { imageId: { $nin: [null, ""] } },
      ],
    });

    const contactWithImages = userData.contacts.map((contact) => {
      const data = contactsWithImages.find(
        (cwi) => contact.email === cwi.email,
      );

      return data
        ? { name: data.name, email: data.email, imageId: data.imageId }
        : { name: contact.name, email: contact.email, imageId: null };
    });

    await client.set(
      `me:${userData.email}`,
      JSON.stringify({
        email: userData.email,
        name: userData.name,
        contacts: contactWithImages,
        imageId: userData.imageId,
      }),
      {
        EX: 86400,
      },
    );
    return res.status(200).json({
      email: userData.email,
      name: userData.name,
      contacts: contactWithImages,
      imageId: userData.imageId,
    });
  } catch (error) {
    console.log("Me endpoint Error : ", error);
  }
});

//getting messages
app.post("/getMessages", async (req, res) => {
  try {
    const accessToken = req.cookies.access_Token;
    const user = jwt.verify(accessToken, process.env.JWT_SECRET);
    const userData = await Message.find({
      $or: [
        { sender: user.email, receiver: req?.body?.selectedUser },
        { sender: req?.body?.selectedUser, receiver: user.email },
      ],
    });

    return res.status(200).json({
      userData,
    });
  } catch (error) {
    console.log("Get Message Error ", error);
  }
});

//Last Message endpoint
app.post("/lastMessages", async (req, res) => {
  try {
    const contacts = req?.body?.allcontacts;

    const accessToken = req.cookies.access_Token;
    const user = jwt.verify(accessToken, process.env.JWT_SECRET);

    const lastMessages = await Promise.all(
      contacts.map(async (contact) => {
        const lastMessage = await Message.findOne({
          $or: [
            {
              sender: user.email,
              receiver: contact.email,
            },
            {
              sender: contact.email,
              receiver: user.email,
            },
          ],
        }).sort({ timestamp: -1 });
        return {
          email: contact.email,
          lastMessage,
        };
      }),
    );

    return res.status(200).json(lastMessages);
  } catch (error) {
    console.log("Last Message Error :-", error);
  }
});

app.post("/addUser", async (req, res) => {
  try {
    const { name, email } = req?.body;
    const accessToken = req.cookies.access_Token;
    const user = jwt.verify(accessToken, process.env.JWT_SECRET);

    const userToBeAdded = await User.findOne({
      email,
    });

    if (!userToBeAdded) {
      return res.status(400).json({
        status: "400",
        message: "User not exists in DB",
      });
    }

    const currentUser = await User.findOne({
      email: user.email,
    });

    const existingUser = currentUser.contacts.find(
      (user) => user.email === email,
    );

    if (existingUser) {
      return res.status(409).json({
        status: "409",
        message: "Existing Contact",
      });
    }

    //adding new user in current user's contacts in DB---------------------------------------
    await User.updateOne(
      { email: currentUser.email },
      {
        $push: {
          contacts: { name: userToBeAdded.name, email: userToBeAdded.email },
        },
      },
    );

    //adding new user in current user's contacts in redis
    const loggedUserCurrent = await client.get(`me:${currentUser.email}`);
    const parsedDataCurrent = JSON.parse(loggedUserCurrent);

    const newDataCurrent = {
      ...parsedDataCurrent,
      contacts: [
        ...parsedDataCurrent.contacts,
        {
          name: userToBeAdded.name,
          email: userToBeAdded.email,
          imageId: userToBeAdded.imageId,
        },
      ],
    };

    await client.set(`me:${currentUser.email}`, JSON.stringify(newDataCurrent));

    //adding current user in new user's contacts in DB---------------------------------------
    await User.updateOne(
      { email: userToBeAdded.email },
      {
        $push: {
          contacts: { name: currentUser.name, email: currentUser.email },
        },
      },
    );

    //adding current user in new user's contacts in redis
    const loggedUserNewUser = await client.get(`me:${userToBeAdded.email}`);
    if (loggedUserNewUser) {
      const parsedDataNewUser = JSON.parse(loggedUserNewUser);

      const newDataNewUser = {
        ...parsedDataNewUser,
        contacts: [
          ...parsedDataNewUser.contacts,
          {
            name: currentUser.name,
            email: currentUser.email,
            imageId: currentUser.imageId,
          },
        ],
      };

      await client.set(
        `me:${userToBeAdded.email}`,
        JSON.stringify(newDataNewUser),
      );
    }

    //Informing New User that Current User has added them in their contact for immediate updation
    // also if the new user is online then immediately update the online status
    const socketIdOfNewUser = await client.get(`socket:${userToBeAdded.email}`);

    if (socketIdOfNewUser) {
      io.to(socketIdOfNewUser).emit("new-contact", {
        name: currentUser.name,
        email: currentUser.email,
        imageId: currentUser.imageId,
      });

      //Informing Current User about Online Status of New added user
      const socketIdOfCurrentUser = await client.get(
        `socket:${currentUser.email}`,
      );
      if (socketIdOfCurrentUser) {
        io.to(socketIdOfCurrentUser).emit(
          "presence_changed",
          userToBeAdded.email,
        );
      }
    }

    return res.status(200).json({
      status: "200",
      message: "User Added to Contact Successfully",
      userData: {
        name: userToBeAdded.name,
        email: userToBeAdded.email,
        imageId: userToBeAdded.imageId,
      },
    });
  } catch (error) {
    console.log("Add Contact Error", error.message);
  }
});

app.patch("/forgotPassword", async (req, res) => {
  try {
    const email = req.body.email;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        status: "404",
        message: "Wrong Email Id !",
      });
    }
    const response = await sendCustomEmail(email);
    if (!response) {
      return res.status(400).json({
        status: "400",
        message: "failed",
      });
    }
    return res.status(200).json({
      status: "200",
      message: "success",
    });
  } catch (error) {
    console.log("Forgot Password Error", error.message);
  }
});

app.post("/verifyOtp", async (req, res) => {
  try {
    const { email, otp } = req?.body;
    const validateOtp = await client.get(`email:${email}`);
    if (otp !== validateOtp) {
      return res.status(422).json({
        status: "422",
        message: "Incorrect OTP !",
      });
    }

    await client.del(`email:${email}`);

    return res.status(200).json({
      status: "200",
      message: "OTP Verified !",
    });
  } catch (error) {
    console.log("Verify OTP Error", error.message);
  }
});

app.post("/setNewPassword", async (req, res) => {
  try {
    const { email, password } = req?.body;
    const userDet = await User.findOne({ email });

    const match = await bcrypt.compare(password, userDet.password);

    if (match) {
      return res.status(422).json({
        status: "422",
        message: "Old Password cannot be same as New Password !",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.updateOne(
      { email },
      { $set: { password: hashedPassword } },
    );

    return res.status(200).json({
      status: "200",
      message: "Password Changed Successfully !",
    });
  } catch (error) {
    console.log("Set New Password Error", error.message);
  }
});

app.put("/uploadAvatar", async (req, res) => {
  try {
    await uploadImageAsync(req, res);

    //Authenticating to get user email
    const accessToken = req.cookies.access_Token;
    const user = jwt.verify(accessToken, process.env.JWT_SECRET);

    //Deleting Old Image from R2 Object Storage
    const userData = await client.get(`me:${user.email}`);
    const parsedData = JSON.parse(userData);
    await deleteImage(parsedData.imageId);

    //resizing image
    const image = await imageResize(req.file.buffer);

    //Creating Unique key for image
    const key = crypto.randomUUID();
    const imageId = key + ".jpeg";

    //saving image to R2 Object Storage
    const response = await saveImage(imageId, image);

    if (!response) {
      return res.status(400).json({
        status: "400",
        message: "Upload Failed",
      });
    }

    //Saving file name in DB
    const data = await User.updateOne(
      { email: user.email },
      {
        $set: { imageId },
      },
    );

    //Adding Image Id in redis
    const cachedData = await client.get(`me:${user.email}`);
    const newData = JSON.parse(cachedData);
    newData.imageId = imageId;

    await client.set(`me:${user.email}`, JSON.stringify(newData));

    for (let contact of newData.contacts) {
      const socketId = await client.get(`socket:${contact.email}`);
      if (socketId) {
        io.to(socketId).emit("profile_update", {
          email: user.email,
          imageId,
        });
      }
    }

    return res.status(200).json({
      status: "200",
      message: "File Uploaded",
      imageId,
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(400).json({
        status: "400",
        message: "Token Expired",
      });
    }
    return res.status(400).json({
      status: "400",
      message: error.message,
    });
  }
});

app.get("/getAvatar/:user/:key", async (req, res) => {
  try {
    const accessToken = req.cookies.access_Token;
    const userDet = jwt.verify(accessToken, process.env.JWT_SECRET);

    const { user, key } = req.params;

    if (user !== userDet.email) {
      return res.status(400).json({
        status: "400",
        message: "Invalid User",
      });
    }

    const imageStream = await getImage(key);

    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

    imageStream.pipe(res);
  } catch (error) {
    console.log("GET Avatar Error", error.message);

    return res.status(500).json({
      status: "500",
      message: "Failed to get image",
    });
  }
});

app.get("/logout", async (req, res) => {
  try {
    const accessToken = req.cookies.access_Token;
    const user = jwt.verify(accessToken, process.env.JWT_SECRET);

    await client.del(`session:${user.email}`);
    await client.del(`me:${user.email}`);

    res.clearCookie("access_Token");
    res.clearCookie("refresh_Token");
    console.log(`${user.email} Logged out !`);

    return res.status(200).json({
      status: 200,
      message: "User Logged Out",
    });
  } catch (error) {
    console.log("Error during logout:", error.message);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
});
