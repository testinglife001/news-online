const { Server } = require("socket.io");
const Report = require("../models/Report");

function initSocket(server) {
  const io = new Server(server, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });
  const cmsPresence = new Map();

  const cmsRoomOf = ({ type, configId }) => `cms:${type || "unknown"}:${configId || "local"}`;
  const emitCmsPresence = (room) => {
    io.to(room).emit("cms-presence-update", cmsPresence.get(room) || []);
  };

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join-report", async ({ reportId, user }) => {
      try {
        if (!reportId) return;
        socket.join(reportId);

        const report = await Report.findById(reportId);
        if (!report) return;

        report.presence = report.presence.filter((entry) => String(entry.userId) !== String(user.id));
        report.presence.push({
          userId: user.id,
          name: user.name,
          color: user.color,
          blockId: "global",
          cursorPosition: 0,
          socketId: socket.id,
        });

        await report.save();
        io.to(reportId).emit("presence-update", report.presence);
      } catch (err) {
        console.error("join-report error:", err);
      }
    });

    socket.on("blocks-update", async ({ reportId, blocks, user }) => {
      try {
        const report = await Report.findById(reportId);
        if (!report) return;

        report.blocks = blocks || [];
        await report.save();
        socket.to(reportId).emit("blocks-update", {
          blocks: report.blocks,
          user: user || null,
          socketId: socket.id,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error("blocks-update error:", err);
      }
    });

    socket.on("comments-update", async ({ reportId, comments }) => {
      try {
        const report = await Report.findById(reportId);
        if (!report) return;

        report.comments = comments || [];
        await report.save();
        socket.to(reportId).emit("comments-update", {
          comments: report.comments,
          socketId: socket.id,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error("comments-update error:", err);
      }
    });

    socket.on("comment-add", async ({ reportId, comment }) => {
      try {
        const report = await Report.findById(reportId);
        if (!report) return;

        report.comments.push(comment);
        await report.save();
        io.to(reportId).emit("comments-update", report.comments);
      } catch (err) {
        console.error("comment-add error:", err);
      }
    });

    socket.on("suggestion-add", async ({ reportId, suggestion }) => {
      try {
        const report = await Report.findById(reportId);
        if (!report) return;

        report.suggestions.push(suggestion);
        await report.save();
        io.to(reportId).emit("suggestions-update", report.suggestions);
      } catch (err) {
        console.error("suggestion-add error:", err);
      }
    });

    socket.on("suggestions-update", async ({ reportId, suggestions }) => {
      try {
        const report = await Report.findById(reportId);
        if (!report) return;

        report.suggestions = suggestions || [];
        await report.save();
        socket.to(reportId).emit("suggestions-update", {
          suggestions: report.suggestions,
          socketId: socket.id,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error("suggestions-update error:", err);
      }
    });

    socket.on("suggestion-status", async ({ reportId, suggestionId, status }) => {
      try {
        const report = await Report.findById(reportId);
        if (!report) return;

        const suggestion = report.suggestions.id(suggestionId);
        if (!suggestion) return;

        suggestion.status = status;
        await report.save();
        io.to(reportId).emit("suggestions-update", report.suggestions);
      } catch (err) {
        console.error("suggestion-status error:", err);
      }
    });

    socket.on("cursor-update", async ({ reportId, userId, blockId, position }) => {
      try {
        const report = await Report.findById(reportId);
        if (!report) return;

        const user = report.presence.find((entry) => String(entry.userId) === String(userId));
        if (!user) return;

        user.blockId = blockId || "global";
        user.cursorPosition = position || 0;
        await report.save();

        io.to(reportId).emit("presence-update", report.presence);
      } catch (err) {
        console.error("cursor-update error:", err);
      }
    });

    socket.on("review-notification", ({ reportId, ...payload }) => {
      if (!reportId) return;
      socket.to(reportId).emit("review-notification", {
        ...payload,
        socketId: socket.id,
        createdAt: new Date().toISOString(),
      });
    });

    socket.on("cms-join", ({ type, configId, user }) => {
      const room = cmsRoomOf({ type, configId });
      socket.join(room);
      const current = (cmsPresence.get(room) || []).filter((entry) => entry.socketId !== socket.id);
      current.push({
        socketId: socket.id,
        userId: user?.id || socket.id,
        name: user?.name || user?.email || "CMS Admin",
        role: user?.role || "admin",
        type,
        configId,
        editing: false,
        joinedAt: new Date().toISOString(),
      });
      cmsPresence.set(room, current);
      emitCmsPresence(room);
    });

    socket.on("cms-editing", ({ type, configId, editing = true }) => {
      const room = cmsRoomOf({ type, configId });
      const current = cmsPresence.get(room) || [];
      const next = current.map((entry) =>
        entry.socketId === socket.id ? { ...entry, editing, lastActiveAt: new Date().toISOString() } : entry
      );
      cmsPresence.set(room, next);
      emitCmsPresence(room);
    });

    socket.on("cms-leave", ({ type, configId }) => {
      const room = cmsRoomOf({ type, configId });
      const next = (cmsPresence.get(room) || []).filter((entry) => entry.socketId !== socket.id);
      cmsPresence.set(room, next);
      socket.leave(room);
      emitCmsPresence(room);
    });

    socket.on("disconnect", async () => {
      try {
        const reports = await Report.find({ "presence.socketId": socket.id });
        for (const report of reports) {
          report.presence = report.presence.filter((entry) => entry.socketId !== socket.id);
          await report.save();
          io.to(report._id.toString()).emit("presence-update", report.presence);
        }
        for (const [room, entries] of cmsPresence.entries()) {
          const next = entries.filter((entry) => entry.socketId !== socket.id);
          cmsPresence.set(room, next);
          emitCmsPresence(room);
        }
      } catch (err) {
        console.error("disconnect error:", err);
      }
    });
  });

  return io;
}

module.exports = initSocket;
