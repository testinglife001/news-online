jest.mock("jsonwebtoken");
jest.mock("../../server/models/User");

const jwt = require("jsonwebtoken");
const User = require("../../server/models/User");
const { auth, adminOnly, authorOnly } = require("../../server/middlewares/authMiddleware");

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("auth middleware", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = "test-secret";
  });

  test("returns 401 when no authorization header", async () => {
    const req = { headers: {} };
    const res = mockRes();
    const next = jest.fn();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when header does not start with Bearer", async () => {
    const req = { headers: { authorization: "Basic token" } };
    const res = mockRes();
    const next = jest.fn();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when token is invalid", async () => {
    jwt.verify.mockImplementation(() => { throw new Error("invalid token"); });
    const req = { headers: { authorization: "Bearer invalid" } };
    const res = mockRes();
    const next = jest.fn();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 when user not found", async () => {
    jwt.verify.mockReturnValue({ id: "user123" });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
    const req = { headers: { authorization: "Bearer valid" } };
    const res = mockRes();
    const next = jest.fn();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("calls next with valid token and existing user", async () => {
    const mockUser = { _id: "user123", name: "Test", role: "admin" };
    jwt.verify.mockReturnValue({ id: "user123" });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(mockUser) });
    const req = { headers: { authorization: "Bearer valid" } };
    const res = mockRes();
    const next = jest.fn();
    await auth(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(req.userInfo).toEqual(mockUser);
  });
});

describe("adminOnly middleware", () => {
  test("returns 401 when no userInfo", () => {
    const req = {};
    const res = mockRes();
    const next = jest.fn();
    adminOnly(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 403 when role is not admin", () => {
    const req = { userInfo: { role: "author" } };
    const res = mockRes();
    const next = jest.fn();
    adminOnly(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test("calls next when role is admin", () => {
    const req = { userInfo: { role: "admin" } };
    const res = mockRes();
    const next = jest.fn();
    adminOnly(req, res, next);
    expect(next).toHaveBeenCalled();
  });
});

describe("authorOnly middleware", () => {
  test("returns 401 when no userInfo", () => {
    const req = {};
    const res = mockRes();
    const next = jest.fn();
    authorOnly(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 403 when role is user", () => {
    const req = { userInfo: { role: "user" } };
    const res = mockRes();
    const next = jest.fn();
    authorOnly(req, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test("calls next when role is author", () => {
    const req = { userInfo: { role: "author" } };
    const res = mockRes();
    const next = jest.fn();
    authorOnly(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  test("calls next when role is admin", () => {
    const req = { userInfo: { role: "admin" } };
    const res = mockRes();
    const next = jest.fn();
    authorOnly(req, res, next);
    expect(next).toHaveBeenCalled();
  });
});
