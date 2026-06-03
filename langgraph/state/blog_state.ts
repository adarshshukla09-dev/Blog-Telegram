import { Annotation } from "@langchain/langgraph";
import "dotenv/config";

export type Blog_Post = {
  title: string;
  content: string;
  videoUrl: string;
  titleOptions:string[];
}

export type Video = {
  videoUrl: string; // ✨ Changed from videoURL to videoUrl
  title: string;
  description: string;
  chatId: string;
  transcript: string;
}

const GraphState = Annotation.Root({
  video: Annotation<Video>(),
  chatId: Annotation<string>(),
  blogPost: Annotation<Blog_Post>(),
  error: Annotation<string>(), // Type it explicitly as a string
});

export default GraphState;