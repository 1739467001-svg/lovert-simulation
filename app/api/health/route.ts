import { NextResponse } from "next/server";

export const runtime = "edge";

export async function GET() {
  try {
    // 检查数据库连接（如果需要）
    // const dbStatus = await checkDatabase();

    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "lovart",
      version: process.env.npm_package_version || "0.1.0",
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 503 }
    );
  }
}
