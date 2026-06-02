const Comment = require("../models/Comment");
const Report = require("../models/Report");
const { sendMail } = require("../services/emailService");

exports.create = async (req, res) => {
  try {
    const { articleSlug, author, email, text, parent } = req.body;

    if (!articleSlug || !text || !text.trim()) {
      return res.status(400).json({ message: "articleSlug and text are required" });
    }

    const report = await Report.findOne({ slug: articleSlug }).select("_id title");
    if (!report) {
      return res.status(404).json({ message: "Article not found" });
    }

    let parentComment = null;
    if (parent) {
      parentComment = await Comment.findById(parent);
      if (!parentComment) {
        return res.status(404).json({ message: "Parent comment not found" });
      }
    }

    const comment = await Comment.create({
      article: report._id,
      articleSlug,
      articleTitle: report.title,
      author: (author || "Reader").trim().slice(0, 100),
      email: email ? email.trim().toLowerCase() : undefined,
      text: text.trim().slice(0, 5000),
      parent: parent || null,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
    });

    if (parentComment && parentComment.email) {
      const articleUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/${articleSlug}`;
      sendMail({
        to: parentComment.email,
        subject: `Reply to your comment on "${report.title}"`,
        html: `<p>Hi ${parentComment.author || "Reader"},</p>
<p><strong>${comment.author}</strong> replied to your comment on <a href="${articleUrl}">${report.title}</a>:</p>
<blockquote style="border-left:3px solid #ccc;padding-left:10px;margin:10px 0;color:#666">${comment.text}</blockquote>
<p>The reply is pending moderation and will appear once approved.</p>
<hr><p style="font-size:12px;color:#999">You're receiving this because you commented on this article. If you no longer wish to receive these notifications, you can stop commenting on this site.</p>`,
      });
    }

    res.status(201).json({
      success: true,
      message: "Comment submitted for moderation",
      comment: {
        _id: comment._id,
        author: comment.author,
        text: comment.text,
        createdAt: comment.createdAt,
        status: comment.status,
      },
    });
  } catch (error) {
    console.error("Comment create error:", error);
    res.status(500).json({ message: "Failed to submit comment" });
  }
};

exports.getByArticle = async (req, res) => {
  try {
    const { articleSlug } = req.params;
    const comments = await Comment.find({
      articleSlug,
      status: "approved",
      parent: null,
    })
      .sort({ createdAt: -1 })
      .select("author text createdAt parent");

    const commentIds = comments.map((c) => c._id);
    const replies = await Comment.find({
      parent: { $in: commentIds },
      status: "approved",
    })
      .sort({ createdAt: 1 })
      .select("author text createdAt parent");

    const repliesByParent = {};
    for (const reply of replies) {
      const pid = reply.parent.toString();
      if (!repliesByParent[pid]) repliesByParent[pid] = [];
      repliesByParent[pid].push(reply);
    }

    const data = comments.map((c) => ({
      ...c.toObject(),
      replies: repliesByParent[c._id.toString()] || [],
    }));

    res.json({ success: true, data, count: data.length });
  } catch (error) {
    console.error("Comment fetch error:", error);
    res.status(500).json({ message: "Failed to fetch comments" });
  }
};

exports.getAll = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status && ["pending", "approved", "rejected"].includes(status)) {
      query.status = status;
    }

    const total = await Comment.countDocuments(query);
    const comments = await Comment.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate("moderatedBy", "name email");

    res.json({
      success: true,
      data: comments,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Comment list error:", error);
    res.status(500).json({ message: "Failed to fetch comments" });
  }
};

exports.approve = async (req, res) => {
  try {
    const comment = await Comment.findByIdAndUpdate(
      req.params.id,
      {
        status: "approved",
        moderatedBy: req.userInfo._id,
        moderatedAt: new Date(),
      },
      { new: true }
    );
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    res.json({ success: true, message: "Comment approved", comment });
  } catch (error) {
    console.error("Comment approve error:", error);
    res.status(500).json({ message: "Failed to approve comment" });
  }
};

exports.reject = async (req, res) => {
  try {
    const comment = await Comment.findByIdAndUpdate(
      req.params.id,
      {
        status: "rejected",
        moderatedBy: req.userInfo._id,
        moderatedAt: new Date(),
      },
      { new: true }
    );
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    res.json({ success: true, message: "Comment rejected", comment });
  } catch (error) {
    console.error("Comment reject error:", error);
    res.status(500).json({ message: "Failed to reject comment" });
  }
};

exports.remove = async (req, res) => {
  try {
    const comment = await Comment.findByIdAndDelete(req.params.id);
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    await Comment.deleteMany({ parent: comment._id });
    res.json({ success: true, message: "Comment deleted" });
  } catch (error) {
    console.error("Comment delete error:", error);
    res.status(500).json({ message: "Failed to delete comment" });
  }
};
