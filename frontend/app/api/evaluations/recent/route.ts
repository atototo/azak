import { NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get("limit") || "20";

    const response = await fetch(
      `${API_BASE}/api/evaluations/recent?limit=${limit}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Recent evaluations fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch recent evaluations" },
      { status: 500 }
    );
  }
}
