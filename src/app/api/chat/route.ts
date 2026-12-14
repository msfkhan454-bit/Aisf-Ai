import { createOpenAI } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  safeValidateUIMessages,
  streamText,
} from "ai";
import type { UIMessage } from "ai";

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return Response.json(
      { error: "Groq is not configured. Add GROQ_API_KEY to your environment." },
      { status: 500 },
    );
  }

  let body: { messages?: unknown };

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  const validation = await safeValidateUIMessages({ messages: body.messages });

  if (!validation.success) {
    return Response.json({ error: "The chat messages are invalid." }, { status: 400 });
  }

  try {
    const groq = createOpenAI({
      name: "groq",
      baseURL: "https://api.groq.com/openai/v1",
      apiKey,
    });

    const result = streamText({
      model: groq.chat("openai/gpt-oss-20b"),
      messages: await convertToModelMessages(validation.data as UIMessage[]),
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        console.error("Groq response stream failed:", error);
        return "The response could not be completed. Please try again.";
      },
    });
  } catch (error) {
    console.error("Groq chat request failed:", error);
    return Response.json(
      { error: "Unable to start the chat response. Please try again." },
      { status: 500 },
    );
  }
}
