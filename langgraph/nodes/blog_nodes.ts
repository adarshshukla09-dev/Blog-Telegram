import type GraphState from "../state/blog_state";
import { getVideoDetails } from "youtube-caption-extractor";
import { llm } from "../../ai/ai.config";
import type { RunnableConfig } from "@langchain/core/runnables";
import type { Telegraf } from "telegraf";

function extractVideoId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?\/]+)/);
  return match?.[1] ?? null;
}

/**
 * NODE 1: Validate and Extract YouTube Metadata & Subtitles
 */
export async function validateAndExtractNode(
  state: typeof GraphState.State,
  config?: RunnableConfig,
) {
  console.log("\n🚀 === [NODE: validateAndExtractNode] START ===");
  console.log("📥 Incoming state.video:", JSON.stringify(state.video, null, 2));
  console.log("📥 Incoming state.chatId:", state.chatId);

  const bot = config?.configurable?.bot as Telegraf;
  const YT_REGEX = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/;
  
  if (!YT_REGEX.test(state.video.videoUrl)) {
    console.error("❌ Error: Invalid YouTube URL format ->", state.video.videoUrl);
    return { error: "Invalid YouTube URL format." };
  }

  try {
    const videoId = extractVideoId(state.video.videoUrl);
    console.log("🔍 Extracted Video ID:", videoId);
    
    if (!videoId) {
      console.error("❌ Error: Could not parse videoId from URL");
      return { error: "Invalid YouTube URL" };
    }

    console.log("🛰️ Fetching data from youtube-caption-extractor...");
    const videoDetails = await getVideoDetails({
      videoID: videoId,
      lang: "en",
    });

    const title = videoDetails.title;
    const description = videoDetails.description;
    const text = videoDetails.subtitles.map((item) => item.text).join(" ");

    console.log("✅ Successfully extracted video information:");
    console.log("📝 Extracted Title:", title);
    console.log("📝 Description length:", description?.length ?? 0, "characters");
    console.log("📝 Transcript length:", text?.length ?? 0, "characters");
    console.log("🏁 === [NODE: validateAndExtractNode] END ===\n");

    return {
      video: {
        videoUrl: state.video.videoUrl,
        title,
        description,
        chatId: state.chatId,
        transcript: text
      }
    };
  } catch (err) {
    console.error("❌ Exception in validateAndExtractNode:", err);
    return {
      error: "Failed to extract data. Ensure Closed Captions (CC) are enabled.",
    };
  }
}

/**
 * NODE 2: Generate an SEO Title using the LLM
 */
export async function createTitle(
  state: typeof GraphState.State,
  config?: RunnableConfig,
) {
  console.log("\n🚀 === [NODE: createTitle] START ===");
  console.log("📥 Checking available data from previous node:");
  console.log("👉 state.video.title:", state.video?.title);
  console.log("👉 state.video.description exists?:", !!state.video?.description);
  console.log("👉 state.video.transcript exists?:", !!state.video?.transcript);

  const bot = config?.configurable?.bot as Telegraf;
  const title = state.video.title;
  const description = state.video.description;
  const transcript = state.video.transcript?.slice(0, 700) ?? "";

  if (!title) {
    console.error("❌ Error: state.video.title is missing! Skipping title generation.");
    return { error: "Missing video title for SEO parsing." };
  }

  const Prompt = `You are an expert SEO content strategist.
Your task is to generate ONE blog post title from the following YouTube content.

YouTube Title: ${title}
YouTube Description: ${description}
First 700 Words of Transcript: ${transcript}

Return only the title and nothing else.`;

  try {
    console.log("🛰️ Sending prompt to LLM for title generation...");
    const response = await llm.invoke(Prompt);
    console.log("✨ LLM Title Response Content:", response.content);
    console.log("🏁 === [NODE: createTitle] END ===\n");

    return {
      blogPost: {
        ...state.blogPost, // ✨ Keeps the object structure safe
        title: response.content as string,
      },
    };
  } catch (err) {
    console.error("❌ Exception in createTitle node:", err);
    return { error: "Title generation failed." };
  }
}

/**
 * NODE 3: Generate the Core Blog Content
 */
export const blogContentNode = async (
  state: typeof GraphState.State,
  config?: RunnableConfig,
) => {
  console.log("\n🚀 === [NODE: blogContentNode] START ===");
  console.log("📥 Checking current State fields:");
  console.log("👉 state.video.title:", state.video?.title);
  console.log("👉 state.blogPost.title (From Node 2):", state.blogPost?.title);
  console.log("👉 state.video.transcript length:", state.video?.transcript?.length ?? 0);

  const bot = config?.configurable?.bot as Telegraf;
  
  if (!state.video?.transcript) {
    console.error("❌ Error: No transcript found in state! Cannot write blog content.");
    return { error: "Missing transcript data for content block generation." };
  }

  try {
    const title = state.video.title;
    const description = state.video.description;
    const transcript = state.video.transcript;

    const Prompt = `You are an expert blog writer, SEO specialist, and content editor.
Your task is to write a complete, high-quality blog post using the provided YouTube content.

YouTube Title: ${title}
YouTube Description: ${description}
Transcript: ${transcript}

Return only the blog post in valid Markdown format.`;

    console.log("🛰️ Sending full transcript payload to LLM for blog generation...");
    const response = await llm.invoke(Prompt);
    
    console.log("✅ Successfully generated blog content.");
    console.log("✨ Generated content preview (first 150 chars):", (response.content as string).slice(0, 150));
    console.log("🏁 === [NODE: blogContentNode] END ===\n");

    return {
      blogPost: {
        ...state.blogPost, // ✨ Critical: Merges and preserves 'title' from Node 2
        videoUrl: state.video.videoUrl,
        content: response.content as string,
      },
    };
  } catch (error) {
    console.error("❌ Exception in blogContentNode:", error);
    return { error: "Blog content generation failed." };
  }
};

/**
 * NODE 4: Final Compilation and Telegram Dispatch
 */
export async function deliverBlogNode(state: typeof GraphState.State, config?: RunnableConfig) {
  console.log("\n🚀 === [NODE: deliverBlogNode] START ===");
  console.log("📥 Final State Inspection before dispatching payload:");
  console.log("👉 state.error:", state.error);
  console.log("👉 state.blogPost.title:", state.blogPost?.title);
  console.log("👉 state.blogPost.videoUrl:", state.blogPost?.videoUrl);
  console.log("👉 state.blogPost.content length:", state.blogPost?.content?.length ?? 0);

  const bot = config?.configurable?.bot as Telegraf;
  if (!bot) {
    console.error("❌ System Error: Telegraf bot instance missing from RunnableConfig context!");
    return {};
  }

  if (state.error) {
    console.error("❌ Graph stopped due to registered error state:", state.error);
    await bot.telegram.sendMessage(state.chatId, `❌ Error: ${state.error}`);
    return {};
  }

  try {
    const blog = state.blogPost;
    if (!blog?.content) {
      console.error("❌ Error: There is no blog content to send!");
      await bot.telegram.sendMessage(state.chatId, "❌ Processing finished but no content was generated.");
      return {};
    }

    const textToSend = `*${blog.title || "Untitled Blog Entry"}*\n\n🔗 ${blog.videoUrl}\n\n${blog.content}`;
    console.log("📏 Prepared final message payload. Size:", textToSend.length, "characters.");

    if (textToSend.length > 4000) {
      console.log("⚠️ Large payload detected (>4000 chars). Segmenting into safe chunks...");
      const chunks = textToSend.match(/[\s\S]{1,4000}/g) || [];
      console.log(`📦 Split into ${chunks.length} message chunks.`);

      for (let i = 0; i < chunks.length; i++) {
        console.log(`📤 Dispatching chunk ${i + 1}/${chunks.length} to Chat ID: ${state.chatId}`);
        await bot.telegram.sendMessage(state.chatId, chunks[i] as string ?? "", { parse_mode: "Markdown" });
      }
    } else {
      console.log(`📤 Sending single unified markdown transmission to Chat ID: ${state.chatId}`);
      await bot.telegram.sendMessage(state.chatId, textToSend, { parse_mode: "Markdown" });
    }
    
    console.log("🎉 Post delivered successfully!");
  } catch (err) {
    console.error("❌ Telegram Delivery API failed execution:", err);
  }

  console.log("🏁 === [NODE: deliverBlogNode] END ===\n");
  return {};
}