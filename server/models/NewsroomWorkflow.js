const mongoose = require("mongoose");
const { Schema } = mongoose;

const NewsroomWorkflowSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    story: { type: Schema.Types.ObjectId, ref: "IngestedStory", index: true },
    project: { type: Schema.Types.ObjectId, ref: "AiNewsStudioProject", index: true },
    presenter: { type: Schema.Types.ObjectId, ref: "AiPresenterProfile" },
    
    stages: {
      import: {
        status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
        timestamp: Date,
        details: Schema.Types.Mixed
      },
      review: {
        status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
        timestamp: Date,
        verifier: { type: Schema.Types.ObjectId, ref: "User" }
      },
      generate: {
        status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
        timestamp: Date,
        details: Schema.Types.Mixed
      },
      render: {
        status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
        job: { type: Schema.Types.ObjectId, ref: "AiRenderJob" },
        timestamp: Date
      },
      draft: {
        status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
        posts: [{ type: Schema.Types.ObjectId, ref: "SocialPost" }],
        timestamp: Date
      },
      dryRun: {
        status: { type: String, enum: ["pending", "completed", "failed"], default: "pending" },
        jobs: [{ type: Schema.Types.ObjectId, ref: "SocialPublishJob" }],
        timestamp: Date
      },
      publish: {
        status: { type: String, enum: ["pending", "completed", "failed", "skipped"], default: "pending" },
        jobs: [{ type: Schema.Types.ObjectId, ref: "SocialPublishJob" }],
        timestamp: Date
      }
    },

    status: {
      type: String,
      enum: ["active", "completed", "failed", "halted"],
      default: "active",
      index: true
    },
    
    currentStage: {
      type: String,
      enum: ["import", "review", "generate", "render", "draft", "dryRun", "publish"],
      default: "import"
    },

    errorLog: [{
      stage: String,
      message: String,
      timestamp: { type: Date, default: Date.now }
    }],

    createdBy: { type: Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

module.exports = mongoose.models.NewsroomWorkflow || mongoose.model("NewsroomWorkflow", NewsroomWorkflowSchema);
