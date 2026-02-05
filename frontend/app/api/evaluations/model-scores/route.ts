import { NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function GET() {
  try {
    const response = await fetch(`${API_BASE}/api/evaluations/model-scores`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Model scores fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch model scores" },
      { status: 500 }
    );
  }
}
