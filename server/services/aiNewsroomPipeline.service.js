const { ingestSource, generatePackageForStory, updateStoryStatus } = require("./ingestion.service");
const { generateStudioProject, queueRender } = require("./aiNewsStudio.service");
const { queueRenderJob, runRenderJob } = require("./aiRenderWorker.service");
const { createSocialDraft, scheduleSocialPost, runPublishJob } = require("./socialAutomation.service");
const { buildDrafts } = require("./aiSocialDryRunWorkflow.service");
const AiPresenterProfile = require("../models/AiPresenterProfile");
const { generateImageAssets } = require("./aiProviderAdapters.service");
const path = require("path");

/**
 * AI Newsroom Pipeline Service
 * Orchestrates: Import -> Review -> Generate -> Render -> Draft -> Dry-Run -> Publish
 */

const NewsroomWorkflow = require("../models/NewsroomWorkflow");

/**
 * AI Newsroom Pipeline Service
 * Orchestrates: Import -> Review -> Generate -> Render -> Draft -> Dry-Run -> Publish
 */

async function autoProcessStory(storyId, { userId, presenterId, platforms = ["facebook", "youtube"], dryRun = true } = {}) {
  console.log(`[NewsroomPipeline] Starting automation for story ${storyId}`);
  
  const workflow = await NewsroomWorkflow.create({
    title: `Automation: Story ${storyId}`,
    story: storyId,
    createdBy: userId,
    currentStage: "import"
  });

  try {
    // 1. IMPORT (Assumed completed since we have storyId)
    workflow.stages.import = { status: "completed", timestamp: new Date(), details: { storyId } };
    workflow.currentStage = "review";
    await workflow.save();

    // 2. REVIEW / VERIFY
    console.log(`[NewsroomPipeline] Stage: Review`);
    const story = await updateStoryStatus(storyId, "verified", { notes: "Auto-verified by newsroom pipeline automation", userId });
    workflow.stages.review = { status: "completed", timestamp: new Date(), verifier: userId };
    workflow.currentStage = "generate";
    await workflow.save();

    // 3. GENERATE (Studio Project)
    console.log(`[NewsroomPipeline] Stage: Generate`);
    const project = await generateStudioProject({
      contentId: story._id,
      contentModel: "IngestedStory",
      presenterId,
      format: "short",
      userId
    });
    workflow.project = project._id;
    workflow.presenter = project.presenter;
    workflow.stages.generate = { status: "completed", timestamp: new Date(), details: { projectId: project._id } };
    workflow.currentStage = "render";
    await workflow.save();

    // 4. RENDER (Queue & Run)
    console.log(`[NewsroomPipeline] Stage: Render`);
    const renderJob = await queueRenderJob(project._id, { userId });
    workflow.stages.render = { status: "pending", job: renderJob._id, timestamp: new Date() };
    await workflow.save();
    
    const completedJob = await runRenderJob(renderJob._id);
    if (completedJob.status !== "succeeded") {
      throw new Error(`Render job failed: ${completedJob.errorMessage}`);
    }
    workflow.stages.render.status = "completed";
    workflow.stages.render.timestamp = new Date();
    workflow.currentStage = "draft";
    await workflow.save();

    // 5. DRAFT
    console.log(`[NewsroomPipeline] Stage: Draft`);
    const videoUrl = completedJob.outputs.find(o => o.kind === "video")?.url;
    const draftsData = buildDrafts(project, videoUrl, platforms);
    
    const socialPosts = [];
    for (const draft of draftsData) {
      const post = await createSocialDraft({
        contentId: story._id,
        contentModel: "IngestedStory",
        provider: draft.provider,
        format: "video",
        userId
      });
      post.mediaUrls = [videoUrl];
      post.caption = draft.caption;
      await post.save();
      socialPosts.push(post._id);
    }
    workflow.stages.draft = { status: "completed", posts: socialPosts, timestamp: new Date() };
    workflow.currentStage = "dryRun";
    await workflow.save();

    // 6. DRY-RUN
    console.log(`[NewsroomPipeline] Stage: Dry-Run`);
    const dryRunJobs = [];
    for (const postId of socialPosts) {
      const { job } = await scheduleSocialPost(postId, { userId, dryRun: true });
      const publishedJob = await runPublishJob(job._id, { forceDryRun: true });
      dryRunJobs.push(publishedJob._id);
    }
    workflow.stages.dryRun = { status: "completed", jobs: dryRunJobs, timestamp: new Date() };
    
    if (dryRun) {
      workflow.status = "completed";
      workflow.stages.publish = { status: "skipped", timestamp: new Date() };
    } else {
      // 7. PUBLISH
      console.log(`[NewsroomPipeline] Stage: Publish`);
      workflow.currentStage = "publish";
      const publishJobs = [];
      for (const postId of socialPosts) {
        const { job } = await scheduleSocialPost(postId, { userId, dryRun: false });
        const publishedJob = await runPublishJob(job._id, { forceDryRun: false });
        publishJobs.push(publishedJob._id);
      }
      workflow.stages.publish = { status: "completed", jobs: publishJobs, timestamp: new Date() };
      workflow.status = "completed";
    }
    await workflow.save();

    return { workflow, story, project, renderJob: completedJob };
  } catch (error) {
    console.error(`[NewsroomPipeline] Automation failed at stage ${workflow.currentStage}:`, error);
    workflow.status = "failed";
    workflow.errorLog.push({ stage: workflow.currentStage, message: error.message });
    await workflow.save();
    throw error;
  }
}

async function generateAiInfluencer(name, userId) {
  const slug = name.toLowerCase().replace(/\s+/g, "-");
  let presenter = await AiPresenterProfile.findOne({ slug });
  
  if (!presenter) {
    presenter = await AiPresenterProfile.create({
      name,
      slug,
      persona: "AI News Influencer - Energetic and Professional",
      disclosure: `Presented by ${name}, an AI news influencer.`,
      visualStyle: "modern bright news studio, depth of field, high quality",
      avatarPrompt: `Portrait of a professional news influencer named ${name}, realistic but fictional identity, friendly expression, newsroom background.`,
      status: "active",
      createdBy: userId
    });
  }

  // Generate avatar image if not present
  if (process.env.AI_PROVIDER_LIVE_CALLS === "true" && !presenter.avatarImageUrl) {
    console.log(`[NewsroomPipeline] Generating avatar for influencer ${name}...`);
    const outputDir = path.resolve("./uploads/presenters");
    
    // Use Pollinations as it requires no API key
    const result = await generateImageAssets({
      provider: "pollinations",
      providers: { image: "pollinations" },
      outputDir,
      headline: presenter.avatarPrompt,
      assets: { visualPrompts: { thumbnail: presenter.avatarPrompt } }
    });

    if (result.assets?.thumbnailPath) {
      presenter.avatarImageUrl = `/uploads/presenters/${path.basename(result.assets.thumbnailPath)}`;
      await presenter.save();
    }
  }

  return presenter;
}

module.exports = {
  autoProcessStory,
  generateAiInfluencer
};
