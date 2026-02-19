import { analyzeSpamKeyword } from "@/lib/ai-spam";
import type { SpamAnalysis } from "@/lib/extended-types";

export const runtime = "nodejs";

interface RequestBody {
  content: string;
}

export async function POST(request: Request) {
  try {
    const body: RequestBody = await request.json();

    if (!body.content || typeof body.content !== "string") {
      return Response.json(
        { error: "Missing or invalid content field" },
        { status: 400 }
      );
    }

    // Currently using keyword-based analysis
    // Can be extended to use ML models for advanced spam detection
    const spam = analyzeSpamKeyword(body.content);

    return Response.json(spam as SpamAnalysis, {
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Spam analysis error:", error);
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error",
      },
      { status: 500 }
    );
  }
}
