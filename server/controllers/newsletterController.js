const crypto = require("crypto");
const Newsletter = require("../models/Newsletter");
const { sendConfirmation, sendUnsubscribeConfirmation } = require("../services/emailService");

exports.subscribe = async (req, res) => {
  try {
    const { email, name, source } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const existing = await Newsletter.findOne({
      email: email.trim().toLowerCase(),
    });

    if (existing) {
      if (existing.status === "subscribed") {
        return res.json({
          success: true,
          message: "You're already subscribed!",
        });
      }

      existing.status = "subscribed";
      existing.subscribedAt = new Date();
      existing.unsubscribedAt = undefined;
      existing.ipAddress = req.ip;
      existing.userAgent = req.headers["user-agent"];
      if (name) existing.name = name.trim().slice(0, 200);
      existing.confirmToken = crypto.randomBytes(32).toString("hex");
      await existing.save();

      sendConfirmation(email.trim(), existing.confirmToken);
      return res.json({
        success: true,
        message: "Welcome back! You're resubscribed.",
      });
    }

    const confirmToken = crypto.randomBytes(32).toString("hex");

    await Newsletter.create({
      email: email.trim().toLowerCase(),
      name: name ? name.trim().slice(0, 200) : undefined,
      source: source || "homepage",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      confirmToken,
    });

    sendConfirmation(email.trim(), confirmToken);

    res.status(201).json({
      success: true,
      message: "Thanks for subscribing!",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.json({
        success: true,
        message: "You're already subscribed!",
      });
    }
    console.error("Newsletter subscribe error:", error);
    res.status(500).json({ message: "Failed to subscribe. Try again." });
  }
};

exports.unsubscribe = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ message: "Email is required" });
    }

    const sub = await Newsletter.findOne({ email: email.trim().toLowerCase() });

    if (!sub) {
      return res.json({ success: true, message: "Email not found in our list." });
    }

    if (sub.status === "unsubscribed") {
      return res.json({ success: true, message: "Already unsubscribed." });
    }

    sub.status = "unsubscribed";
    sub.unsubscribedAt = new Date();
    await sub.save();

    sendUnsubscribeConfirmation(email.trim());

    res.json({ success: true, message: "Unsubscribed successfully." });
  } catch (error) {
    console.error("Newsletter unsubscribe error:", error);
    res.status(500).json({ message: "Failed to unsubscribe." });
  }
};

exports.list = async (req, res) => {
  try {
    const { status, page = 1, limit = 20, search } = req.query;
    const query = {};

    if (status && ["subscribed", "unsubscribed", "bounced"].includes(status)) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { email: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
      ];
    }

    const total = await Newsletter.countDocuments(query);
    const subscribers = await Newsletter.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      data: subscribers,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Newsletter list error:", error);
    res.status(500).json({ message: "Failed to fetch subscribers." });
  }
};

exports.remove = async (req, res) => {
  try {
    const sub = await Newsletter.findByIdAndDelete(req.params.id);
    if (!sub) return res.status(404).json({ message: "Subscriber not found" });
    res.json({ success: true, message: "Subscriber deleted." });
  } catch (error) {
    console.error("Newsletter delete error:", error);
    res.status(500).json({ message: "Failed to delete subscriber." });
  }
};

exports.stats = async (req, res) => {
  try {
    const [total, subscribed, unsubscribed, bounced] = await Promise.all([
      Newsletter.countDocuments(),
      Newsletter.countDocuments({ status: "subscribed" }),
      Newsletter.countDocuments({ status: "unsubscribed" }),
      Newsletter.countDocuments({ status: "bounced" }),
    ]);

    res.json({ success: true, data: { total, subscribed, unsubscribed, bounced } });
  } catch (error) {
    console.error("Newsletter stats error:", error);
    res.status(500).json({ message: "Failed to get stats." });
  }
};

exports.confirm = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ message: "Confirmation token is required" });
    }

    const sub = await Newsletter.findOne({ confirmToken: token });

    if (!sub) {
      return res.status(400).json({ success: false, message: "Invalid or expired confirmation token" });
    }

    if (sub.status === "subscribed") {
      const redirectUrl = new URL("/newsletter/confirmed", process.env.SITE_URL || "http://localhost:3000");
      return res.redirect(redirectUrl.href);
    }

    sub.status = "subscribed";
    sub.subscribedAt = new Date();
    sub.confirmToken = crypto.randomBytes(32).toString("hex");
    await sub.save();

    const redirectUrl = new URL("/newsletter/confirmed", process.env.SITE_URL || "http://localhost:3000");
    res.redirect(redirectUrl.href);
  } catch (error) {
    console.error("Newsletter confirm error:", error);
    res.status(500).json({ message: "Failed to confirm subscription." });
  }
};
