import jwt, { JwtPayload } from "jsonwebtoken";
import { z } from "zod";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseOrThrow } from "../utils/parseOrThrow.js";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
};

const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
});
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

const generateTokens = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");
  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();
  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });
  return { accessToken, refreshToken };
};

export const registerUser = asyncHandler(async (req, res) => {
  const { fullName, email, password } = parseOrThrow(registerSchema, req.body);

  if ((await User.countDocuments()) > 0) {
    throw new ApiError(403, "Registration is closed. Ask an admin to create your account");
  }

  if (await User.findOne({ email })) throw new ApiError(409, "Email already registered");

  // first user automatically becomes admin
  const user = await User.create({ fullName, email, password, role: "admin" });

  const { accessToken, refreshToken } = await generateTokens(user._id.toString());
  const created = await User.findById(user._id).select("-password -refreshToken");
  res.status(201)
  .cookie("accessToken", accessToken, cookieOptions)
  .cookie("refreshToken", refreshToken, cookieOptions)
  .json(new ApiResponse(201, { user: created }, "User registered"));
});
const createUserSchema = registerSchema.extend({
  role: z.enum(["admin", "reviewer"]).default("reviewer"),
});

export const createUserByAdmin = asyncHandler(async (req, res) => {
  const data = parseOrThrow(createUserSchema, req.body);
  if (await User.findOne({ email: data.email })) throw new ApiError(409, "Email already registered");
  const user = await User.create(data);
  const created = await User.findById(user._id).select("-password -refreshToken");
  res.status(201).json(new ApiResponse(201, created, "User created"));
});

export const getUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select("-password -refreshToken").sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, users, "Users fetched"));
});

export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = parseOrThrow(loginSchema, req.body);

  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, "User does not exist");
  if (!(await user.isPasswordCorrect(password))) throw new ApiError(401, "Invalid credentials");

  const { accessToken, refreshToken } = await generateTokens(user._id.toString());
  const loggedIn = await User.findById(user._id).select("-password -refreshToken");

  res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(new ApiResponse(200, { user: loggedIn }, "Logged in"));
});

export const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user!._id, { $unset: { refreshToken: 1 } });
  res
    .status(200)
    .clearCookie("accessToken", cookieOptions)
    .clearCookie("refreshToken", cookieOptions)
    .json(new ApiResponse(200, {}, "Logged out"));
});

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const incoming = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!incoming) throw new ApiError(401, "Refresh token missing");

  let decoded: JwtPayload;
  try {
    decoded = jwt.verify(incoming, process.env.REFRESH_TOKEN_SECRET as string) as JwtPayload;
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const user = await User.findById(decoded._id);
  if (!user || user.refreshToken !== incoming) throw new ApiError(401, "Refresh token not valid");

  const { accessToken, refreshToken } = await generateTokens(user._id.toString());
  res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions)
    .cookie("refreshToken", refreshToken, cookieOptions)
    .json(new ApiResponse(200, { accessToken, refreshToken }, "Token refreshed"));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, req.user, "Current user"));
});