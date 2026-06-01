import { llm } from "../../ai/ai.config.ts";
import { BlogState } from "../state/blog_state.ts";
import "dotenv/config";
export const BlogNodes = {
  /**
   * Node 1: Generates a catchy blog title based on the input topic
   */
  generateTitle: async (state: typeof BlogState.State) => {
    console.log("--- GENERATING TITLE ---");
    
    const prompt = `You are a professional blogger. Generate a catchy, creative blog title based on this topic: "${state.topic}". Return ONLY the title text, nothing else.`;
    
    const response = await llm.invoke(prompt);
    const titleText = response.content as string;

    // Return the update for the state. 
    // We safely initialize or spread existing Blog object structure.
    return {
      Blog: {
        title: titleText.trim(),
        content: state.Blog?.content || "",
      },
    };
  },

  /**
   * Node 2: Generates the main body content using the topic and generated title
   */
  generateContent: async (state: typeof BlogState.State) => {
    console.log("--- GENERATING CONTENT ---");
    
    const prompt = `Write an engaging, insightful blog post for the topic: "${state.topic}". 
Use the following title: "${state.Blog.title}". 
Make it informative and well-structured.`;

    const response = await llm.invoke(prompt);
    const contentText = response.content as string;

    // Return the final state update
    return {
      Blog: {
        title: state.Blog.title,
        content: contentText.trim(),
      },
    };
  },
};