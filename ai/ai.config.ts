import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";

console.log("Key loaded:", !!process.env.OPENROUTER_API_KEY);

export const llm = new ChatOpenAI({
  model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  temperature: 0.9,
  apiKey: process.env.OPENROUTER_API_KEY, // LangChain standard property
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
    // Optional: Add OpenRouter ranking headers so your app shows up on leaderboards
    defaultHeaders: {
      "HTTP-Referer": "https://localhost:3000", // Your app's URL
      "X-Title": "LangGraph Blog Generator",    // Your app's name
    },
  },
});