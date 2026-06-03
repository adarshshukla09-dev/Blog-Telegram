import { StateGraph, MemorySaver } from "@langchain/langgraph";
import GraphState from "../state/blog_state";
import { blogContentNode, createTitle, deliverBlogNode, validateAndExtractNode } from "../nodes/blog_nodes";

const workflow = new StateGraph(GraphState)
  .addNode("validate_extract", validateAndExtractNode)
  .addNode("create_title", createTitle)
  .addNode("generate_content", blogContentNode)
  .addNode("deliver_blog", deliverBlogNode)

  .addEdge("__start__", "validate_extract")
  .addEdge("validate_extract", "create_title")
  .addEdge("create_title", "generate_content")
  .addEdge("generate_content", "deliver_blog")
  .addEdge("deliver_blog", "__end__");

export const myLangGraphApp = workflow.compile({
  checkpointer: new MemorySaver(),
  interruptAfter: ["create_title"], 
});