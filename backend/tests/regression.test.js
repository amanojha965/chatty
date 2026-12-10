import { describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import { registerSchema, loginSchema } from "../src/schemas/user.schemas.js";
import { validate } from "../src/middleware/validate.middleware.js";
import { getCookieOptions, generateToken } from "../src/lib/utils.js";
import { protectRoute } from "../src/middleware/auth.middleware.js";
import { checkAuth, login, logout, signup } from "../src/controllers/auth.controller.js";
import {
  getMessages,
  markMessagesAsSeen,
  searchMessages,
  sendMessage,
} from "../src/controllers/message.controller.js";
import { getOnlineUserIds, getReceiverSocketId } from "../src/lib/socket.js";
import { isCloudinaryConfigured } from "../src/lib/cloudinary.js";
import { connectDB } from "../src/lib/db.js";
import User from "../src/models/user.model.js";
import Message from "../src/models/message.model.js";

function createMockRes(req = {}) {
  const res = {
    req,
    statusCode: 200,
    body: null,
    cookies: [],
    clearedCookies: [],
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, value, options) {
      this.cookies.push({ name, value, options });
      return this;
    },
    clearCookie(name, options) {
      this.clearedCookies.push({ name, options });
      return this;
    },
  };
  return res;
}

describe("Validation schemas and middleware", () => {
  it("normalizes email and trims fullName on registerSchema", () => {
    const { error, value } = registerSchema.validate({
      fullName: "  Alice Smith  ",
      email: "  Alice@Example.COM  ",
      password: "Password#1",
      extraField: "should-be-stripped",
    }, { stripUnknown: true });

    assert.equal(error, undefined);
    assert.equal(value.fullName, "Alice Smith");
    assert.equal(value.email, "alice@example.com");
    assert.equal(value.extraField, undefined);
  });

  it("rejects whitespace-only fullName and weak password", () => {
    const { error } = registerSchema.validate(
      { fullName: "   ", email: "bad", password: "weak" },
      { abortEarly: false }
    );
    assert.ok(error);
    assert.ok(error.details.length >= 3);
  });

  it("validate middleware populates both message and errors on failure", () => {
    const mw = validate(loginSchema);
    const req = { body: { email: "not-an-email", password: "123" } };
    const res = createMockRes(req);
    let nextCalled = false;

    mw(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.ok(typeof res.body.message === "string" && res.body.message.length > 0);
    assert.ok(Array.isArray(res.body.errors) && res.body.errors.length >= 2);
  });

  it("registerSchema reports custom errors for missing fields and oversized fullName", () => {
    const missing = registerSchema.validate({}, { abortEarly: false });
    assert.ok(missing.error);
    const messages = missing.error.details.map((d) => d.message);
    assert.ok(messages.includes("Email is required"));
    assert.ok(messages.includes("Full name is required"));
    assert.ok(messages.includes("Password is required"));

    const oversized = registerSchema.validate({
      fullName: "A".repeat(31),
      email: "valid@example.com",
      password: "Password#1",
    });
    assert.ok(oversized.error);
  });

  it("loginSchema normalizes email casing and requires password", () => {
    const valid = loginSchema.validate({
      email: "  USER@Example.COM ",
      password: "secret12",
    });
    assert.equal(valid.error, undefined);
    assert.equal(valid.value.email, "user@example.com");

    const missingPwd = loginSchema.validate({ email: "user@example.com" });
    assert.ok(missingPwd.error);
    assert.equal(missingPwd.error.details[0].message, "Password is required");
  });

  it("validate middleware rejects array or primitive JSON payloads with 400", () => {
    const mw = validate(loginSchema);
    for (const invalidBody of [[], null, "raw-string", 42]) {
      const req = { body: invalidBody };
      const res = createMockRes(req);
      let nextCalled = false;
      mw(req, res, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);
    }
  });
});

describe("Cookie security and JWT helpers", () => {
  it("sets secure: false on localhost HTTP and secure: true on production HTTPS domains", () => {
    const prevEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = "production";
      const localOpts = getCookieOptions({
        hostname: "localhost",
        secure: false,
        headers: {},
      });
      assert.equal(localOpts.httpOnly, true);
      assert.equal(localOpts.sameSite, "strict");
      assert.equal(localOpts.secure, false);

      const prodHttpsOpts = getCookieOptions({
        hostname: "chatty.onrender.com",
        secure: false,
        headers: { "x-forwarded-proto": "https, http" },
      });
      assert.equal(prodHttpsOpts.secure, true);

      const ipv4LoopbackOpts = getCookieOptions({
        hostname: "::ffff:127.0.0.1",
        secure: false,
        headers: {},
      });
      assert.equal(ipv4LoopbackOpts.secure, false);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it("generateToken signs JWT and sets jwt cookie", () => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "unit-test-secret";
    try {
      const req = { hostname: "localhost", secure: false, headers: {} };
      const res = createMockRes(req);
      const token = generateToken("507f1f77bcf86cd799439011", res);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      assert.equal(decoded.userId, "507f1f77bcf86cd799439011");
      assert.equal(res.cookies.length, 1);
      assert.equal(res.cookies[0].name, "jwt");
      assert.equal(res.cookies[0].options.httpOnly, true);
    } finally {
      process.env.JWT_SECRET = prevSecret;
    }
  });

  it("generateToken throws when JWT_SECRET is unset", () => {
    const prevSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    try {
      const res = createMockRes({ hostname: "localhost", headers: {} });
      assert.throws(() => generateToken("507f1f77bcf86cd799439011", res), /JWT_SECRET/);
    } finally {
      if (prevSecret !== undefined) process.env.JWT_SECRET = prevSecret;
    }
  });
});

describe("protectRoute middleware", () => {
  it("returns 401 when no token is provided", async () => {
    const req = { cookies: {} };
    const res = createMockRes(req);
    let nextCalled = false;

    await protectRoute(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  it("returns 401 and clears cookie for expired or invalid JWT", async () => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "unit-test-secret";
    try {
      const expired = jwt.sign({ userId: "507f1f77bcf86cd799439011" }, process.env.JWT_SECRET, {
        expiresIn: -5,
      });

      for (const token of [expired, "malformed.jwt.token"]) {
        const req = { cookies: { jwt: token }, hostname: "localhost", headers: {} };
        const res = createMockRes(req);
        await protectRoute(req, res, () => {});
        assert.equal(res.statusCode, 401);
        assert.equal(res.clearedCookies.length, 1);
      }
    } finally {
      process.env.JWT_SECRET = prevSecret;
    }
  });

  it("returns 401 when JWT cookie is whitespace-only or encodes an invalid ObjectId", async () => {
    const prevSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "unit-test-secret";
    try {
      const wsReq = { cookies: { jwt: "   " } };
      const wsRes = createMockRes(wsReq);
      await protectRoute(wsReq, wsRes, () => {});
      assert.equal(wsRes.statusCode, 401);

      const badIdToken = jwt.sign({ userId: "not-a-valid-object-id" }, process.env.JWT_SECRET);
      const badReq = { cookies: { jwt: badIdToken }, hostname: "localhost", headers: {} };
      const badRes = createMockRes(badReq);
      await protectRoute(badReq, badRes, () => {});
      assert.equal(badRes.statusCode, 401);
      assert.equal(badRes.clearedCookies.length, 1);
    } finally {
      process.env.JWT_SECRET = prevSecret;
    }
  });
});

describe("Message controller input guards and socket lookup", () => {
  it("rejects invalid ObjectIds in getMessages, markMessagesAsSeen, and sendMessage with 400", async () => {
    const fakeUserId = new mongoose.Types.ObjectId();

    const res1 = createMockRes();
    await getMessages({ params: { id: "not-an-id" }, user: { _id: fakeUserId } }, res1);
    assert.equal(res1.statusCode, 400);

    const res2 = createMockRes();
    await markMessagesAsSeen({ params: { id: "not-an-id" }, user: { _id: fakeUserId } }, res2);
    assert.equal(res2.statusCode, 400);

    const res3 = createMockRes();
    await sendMessage(
      { params: { id: "not-an-id" }, body: { text: "hi" }, user: { _id: fakeUserId } },
      res3
    );
    assert.equal(res3.statusCode, 400);

    const res4 = createMockRes();
    await searchMessages(
      { params: { id: "not-an-id" }, query: { q: "hi" }, user: { _id: fakeUserId } },
      res4
    );
    assert.equal(res4.statusCode, 400);
  });

  it("rejects empty or oversized search queries in searchMessages", async () => {
    const fakeUserId = new mongoose.Types.ObjectId();
    const validTargetId = new mongoose.Types.ObjectId().toString();

    const emptyRes = createMockRes();
    await searchMessages(
      { params: { id: validTargetId }, query: { q: "   " }, user: { _id: fakeUserId } },
      emptyRes
    );
    assert.equal(emptyRes.statusCode, 400);

    const longRes = createMockRes();
    await searchMessages(
      { params: { id: validTargetId }, query: { q: "x".repeat(101) }, user: { _id: fakeUserId } },
      longRes
    );
    assert.equal(longRes.statusCode, 400);
  });

  it("rejects empty text and invalid base64 image payloads", async () => {
    const origExists = User.exists;
    User.exists = async () => ({ _id: new mongoose.Types.ObjectId() });
    try {
      const validId = new mongoose.Types.ObjectId().toString();
      const senderId = new mongoose.Types.ObjectId();

      const emptyRes = createMockRes();
      await sendMessage(
        { params: { id: validId }, body: { text: "   " }, user: { _id: senderId } },
        emptyRes
      );
      assert.equal(emptyRes.statusCode, 400);

      const longRes = createMockRes();
      await sendMessage(
        { params: { id: validId }, body: { text: "a".repeat(5001) }, user: { _id: senderId } },
        longRes
      );
      assert.equal(longRes.statusCode, 400);

      const badImgRes = createMockRes();
      await sendMessage(
        {
          params: { id: validId },
          body: { image: "data:text/plain;base64,SGVsbG8=" },
          user: { _id: senderId },
        },
        badImgRes
      );
      assert.equal(badImgRes.statusCode, 400);

      const nonStrImgRes = createMockRes();
      await sendMessage(
        {
          params: { id: validId },
          body: { image: { url: "invalid" } },
          user: { _id: senderId },
        },
        nonStrImgRes
      );
      assert.equal(nonStrImgRes.statusCode, 400);

      const oversizedBase64 = "data:image/png;base64," + "A".repeat(7_000_000);
      const bigImgRes = createMockRes();
      await sendMessage(
        {
          params: { id: validId },
          body: { image: oversizedBase64 },
          user: { _id: senderId },
        },
        bigImgRes
      );
      assert.equal(bigImgRes.statusCode, 400);
    } finally {
      User.exists = origExists;
    }
  });

  it("sendMessage returns 404 when recipient user does not exist", async () => {
    const origExists = User.exists;
    User.exists = async () => null;
    try {
      const validId = new mongoose.Types.ObjectId().toString();
      const senderId = new mongoose.Types.ObjectId();
      const res = createMockRes();
      await sendMessage(
        { params: { id: validId }, body: { text: "Hello" }, user: { _id: senderId } },
        res
      );
      assert.equal(res.statusCode, 404);
    } finally {
      User.exists = origExists;
    }
  });

  it("searchMessages escapes regex special characters without throwing", async () => {
    const origFind = Message.find;
    let capturedFilter = null;
    Message.find = (filter) => {
      capturedFilter = filter;
      return {
        sort() {
          return this;
        },
        limit() {
          return this;
        },
        lean: async () => [],
      };
    };
    try {
      const res = createMockRes();
      await searchMessages(
        {
          params: { id: new mongoose.Types.ObjectId().toString() },
          query: { q: "price ($100) + [test]?" },
          user: { _id: new mongoose.Types.ObjectId() },
        },
        res
      );
      assert.equal(res.statusCode, 200);
      assert.deepEqual(res.body, []);
      const regexPattern = capturedFilter.$and[1].text.$regex;
      assert.doesNotThrow(() => new RegExp(regexPattern, "i"));
    } finally {
      Message.find = origFind;
    }
  });

  it("markMessagesAsSeen returns modifiedCount 0 when senderId matches current user", async () => {
    const myId = new mongoose.Types.ObjectId();
    const res = createMockRes();
    await markMessagesAsSeen({ params: { id: myId.toString() }, user: { _id: myId } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.modifiedCount, 0);
    assert.equal(res.body.seenAt, null);
  });

  it("checkAuth returns 401 when user is missing and logout clears jwt cookie", () => {
    const unauthRes = createMockRes();
    checkAuth({}, unauthRes);
    assert.equal(unauthRes.statusCode, 401);

    const okRes = createMockRes();
    checkAuth({ user: { _id: "u1", email: "a@b.com" } }, okRes);
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.body.email, "a@b.com");

    const logoutReq = { hostname: "localhost", headers: {} };
    const logoutRes = createMockRes(logoutReq);
    logout(logoutReq, logoutRes);
    assert.equal(logoutRes.statusCode, 200);
    assert.equal(logoutRes.clearedCookies.length, 1);
    assert.equal(logoutRes.clearedCookies[0].name, "jwt");
  });

  it("signup and login reject non-string password payloads with 400", async () => {
    const signupRes = createMockRes();
    await signup(
      { body: { fullName: "Alice", email: "alice@example.com", password: { $ne: "" } } },
      signupRes
    );
    assert.equal(signupRes.statusCode, 400);

    const loginRes = createMockRes();
    await login(
      { body: { email: "alice@example.com", password: 123456 } },
      loginRes
    );
    assert.equal(loginRes.statusCode, 400);
  });

  it("isCloudinaryConfigured returns true only when all three credentials are set", () => {
    const prev = {
      name: process.env.CLOUDINARY_CLOUD_NAME,
      key: process.env.CLOUDINARY_API_KEY,
      secret: process.env.CLOUDINARY_API_SECRET,
    };
    try {
      process.env.CLOUDINARY_CLOUD_NAME = "demo";
      process.env.CLOUDINARY_API_KEY = "key";
      process.env.CLOUDINARY_API_SECRET = "secret";
      assert.equal(isCloudinaryConfigured(), true);

      delete process.env.CLOUDINARY_API_SECRET;
      assert.equal(isCloudinaryConfigured(), false);
    } finally {
      if (prev.name !== undefined) process.env.CLOUDINARY_CLOUD_NAME = prev.name;
      else delete process.env.CLOUDINARY_CLOUD_NAME;
      if (prev.key !== undefined) process.env.CLOUDINARY_API_KEY = prev.key;
      else delete process.env.CLOUDINARY_API_KEY;
      if (prev.secret !== undefined) process.env.CLOUDINARY_API_SECRET = prev.secret;
      else delete process.env.CLOUDINARY_API_SECRET;
    }
  });

  it("User and Message Mongoose schemas normalize fields and enforce bounds", () => {
    const userDoc = new User({
      email: "  TEST@Example.COM ",
      fullName: "  Jane Doe  ",
      password: "hashedPassword123",
    });
    assert.equal(userDoc.validateSync(), undefined);
    assert.equal(userDoc.email, "test@example.com");
    assert.equal(userDoc.fullName, "Jane Doe");
    assert.equal(userDoc.profilePic, "");

    const msgDoc = new Message({
      senderId: new mongoose.Types.ObjectId(),
      receiverId: new mongoose.Types.ObjectId(),
      text: "x".repeat(5001),
    });
    const msgErr = msgDoc.validateSync();
    assert.ok(msgErr?.errors?.text);
    assert.equal(msgDoc.seen, false);
  });

  it("connectDB rejects with a clear error when MONGODB_URI is missing", async () => {
    const prevUri = process.env.MONGODB_URI;
    const origError = console.error;
    delete process.env.MONGODB_URI;
    console.error = () => {};
    try {
      await assert.rejects(() => connectDB(), /MONGODB_URI/);
    } finally {
      console.error = origError;
      if (prevUri !== undefined) process.env.MONGODB_URI = prevUri;
    }
  });

  it("getReceiverSocketId and getOnlineUserIds handle offline and empty inputs", () => {
    assert.equal(getReceiverSocketId("507f1f77bcf86cd799439011"), undefined);
    assert.equal(getReceiverSocketId(""), undefined);
    assert.equal(getReceiverSocketId(null), undefined);
    assert.ok(Array.isArray(getOnlineUserIds()));
  });
});
