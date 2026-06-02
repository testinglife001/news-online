const AiRenderJob = require("../models/AiRenderJob");
const { queueRenderJob, runRenderJob } = require("../services/aiRenderWorker.service");
const { deliveryStatus } = require("../services/renderAssetDelivery.service");

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const listJobs = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.engine) filter.engine = req.query.engine;
  if (req.query.projectId) filter.project = req.query.projectId;
  const jobs = await AiRenderJob.find(filter)
    .populate("project")
    .sort({ runAt: -1, updatedAt: -1 })
    .limit(Math.min(100, Number(req.query.limit) || 50));
  res.json({ success: true, data: jobs });
});

const getJob = asyncHandler(async (req, res) => {
  const job = await AiRenderJob.findById(req.params.id).populate("project");
  if (!job) return res.status(404).json({ success: false, message: "Render job not found" });
  return res.json({ success: true, data: job });
});

const queueJob = asyncHandler(async (req, res) => {
  const job = await queueRenderJob(req.body.projectId, {
    engine: req.body.engine,
    runAt: req.body.runAt,
    userId: req.userInfo?._id,
  });
  res.status(201).json({ success: true, data: job });
});

const runJob = asyncHandler(async (req, res) => {
  const job = await runRenderJob(req.params.id);
  res.json({ success: true, data: job });
});

const mediaDeliveryStatus = asyncHandler(async (req, res) => {
  res.json({ success: true, data: deliveryStatus() });
});

module.exports = {
  getJob,
  listJobs,
  mediaDeliveryStatus,
  queueJob,
  runJob,
};
