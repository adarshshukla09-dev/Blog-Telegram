import { StateSchema, MessagesValue, type GraphNode, StateGraph, START, END, Annotation } from "@langchain/langgraph";
import * as z from "zod";
import "dotenv/config";

type Blog ={
    title: string;
    content: string;
}
export  const BlogState = Annotation.Root({
  topic: Annotation<string>,
  Blog:Annotation<Blog>,
});
