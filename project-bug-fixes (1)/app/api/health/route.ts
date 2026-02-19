export const runtime = "nodejs";

export async function GET() {
  return Response.json(
    {
      status: "ok",
      timestamp: new Date().toISOString(),
      version: "1.0.0",
      services: {
        sentiment: "online",
        toxicity: "online",
        spam: "online",
      },
    },
    {
      headers: {
        "Content-Type": "application/json",
      },
    }
  );
}
