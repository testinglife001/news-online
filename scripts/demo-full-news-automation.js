/**
 * Full AI Newsroom Automation Demo Script
 * 
 * Demonstrates:
 * 1. Import from RSS
 * 2. Review/Auto-verify
 * 3. Generate AI News Package (Script, Scenes, Prompts)
 * 4. AI Influencer Generation
 * 5. Faceless Video Generation (using generated b-roll)
 * 6. Social Automation (FB/YT Drafts & Dry-run)
 */

require('dotenv').config();
const mongoose = require('mongoose');
const { autoProcessStory, generateAiInfluencer } = require('../server/services/aiNewsroomPipeline.service');
const { ingestSource } = require('../server/services/ingestion.service');
const Source = require('../server/models/Source');
const User = require('../server/models/User');

const FREE_PROVIDERS_LIST = `
================================================================================
FREE AI PROVIDERS (NO CREDIT CARD REQUIRED)
================================================================================
1. TEXT/SCRIPT GENERATION:
   - Pollinations.ai Text: https://pollinations.ai/ (KEYLESS, totally free)
   - Groq (Llama 3): https://groq.com/ (Fastest free tier)
   - Google Gemini 1.5 Flash: https://aistudio.google.com/ (Free for low usage)
   - OpenRouter: https://openrouter.ai/ (Access free models like Mistral/Gemma)
   - Together AI: https://www.together.ai/ (Generous free credits for Llama 3)
   
2. VOICE/TTS GENERATION:
   - Microsoft Edge TTS: (Built-in via edge-tts CLI, high quality, keyless free)
   - Piper TTS: (Local, offline, open-source)
   - ElevenLabs: (Free tier available)
   
3. IMAGE GENERATION (INFLUENCERS/B-ROLL):
   - Pollinations.ai Image: https://pollinations.ai/ (KEYLESS free API)
   - Hugging Face SDXL/Flux: https://huggingface.co/ (Free Inference API)
   - Leonardo.ai: (Daily free credits)
   
4. VIDEO ASSEMBLY/ANIMATION:
   - FFmpeg: (Local, open-source, powerful - now with Ken Burns motion)
   - Pollinations.ai Video: (KEYLESS experimental video generation)
   - SadTalker: (Local animation for AI presenters, open-source)
================================================================================
`;

async function runDemo() {
  console.log(FREE_PROVIDERS_LIST);

  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/news-online');
    console.log('Connected to MongoDB');

    // 0. Ensure we have a user and a source
    let user = await User.findOne({ role: 'admin' });
    if (!user) {
      user = await User.create({ email: 'admin@example.com', password: 'password123', role: 'admin', username: 'admin' });
    }

    let source = await Source.findOne({ name: 'BBC News' });
    if (!source) {
      source = await Source.create({
        name: 'BBC News',
        feedUrl: 'http://feeds.bbci.co.uk/news/rss.xml',
        type: 'rss',
        category: 'World',
        status: 'active'
      });
    }

    console.log('\n--- PHASE 1: IMPORT ---');
    const importResult = await ingestSource(source._id, { userId: user._id, limit: 1 });
    const story = importResult.results[0]?.story;
    if (!story) {
      console.log('No new stories found. Using an existing one if available.');
    } else {
      console.log(`Imported story: ${story.title}`);
    }

    // Use the imported story or find one
    const targetStory = story || (await require('../server/models/IngestedStory').findOne());
    if (!targetStory) {
      throw new Error('No story found to process');
    }

    console.log('\n--- PHASE 2: AI INFLUENCER GENERATION ---');
    const influencer = await generateAiInfluencer('Nira AI', user._id);
    console.log(`AI Influencer ready: ${influencer.name} (${influencer.avatarImageUrl || 'no avatar yet'})`);

    console.log('\n--- PHASE 3-7: PIPELINE AUTOMATION (REVIEW -> GENERATE -> RENDER -> DRAFT -> DRY-RUN) ---');
    console.log('Starting full pipeline (this may take 1-2 minutes if live calls are enabled)...');
    
    // Enable live calls for demo if keys exist
    process.env.AI_PROVIDER_LIVE_CALLS = 'true';
    process.env.AI_RENDER_GENERATE_IMAGES = 'true';
    process.env.SOCIAL_PUBLISH_DRY_RUN = 'true';

    const result = await autoProcessStory(targetStory._id, {
      userId: user._id,
      presenterId: influencer._id,
      dryRun: true
    });

    console.log('\n--- DEMO COMPLETED SUCCESSFULLY ---');
    console.log(`Workflow ID: ${result.workflow._id}`);
    console.log(`Story: ${result.story.title}`);
    console.log(`Video URL: ${result.renderJob.outputs.find(o => o.kind === 'video')?.url}`);
    console.log(`Final Status: ${result.workflow.status}`);
    
    const stages = result.workflow.stages;
    console.log('\nPipeline Stage Status:');
    ['import', 'review', 'generate', 'render', 'draft', 'dryRun', 'publish'].forEach(stage => {
      console.log(` - [${stage.toUpperCase()}]: ${stages[stage].status}`);
    });

  } catch (error) {
    console.error('Demo failed:', error);
  } finally {
    await mongoose.disconnect();
  }
}

runDemo();
