import { NextResponse } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;

    const response = await fetch(
      `${API_BASE}/api/evaluations/stocks/${code}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Stock evaluations fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch stock evaluations" },
      { status: 500 }
    );
  }
}
