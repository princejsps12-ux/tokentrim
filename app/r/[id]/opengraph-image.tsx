import { ImageResponse } from "next/og";
import { loadSharedResult } from "../../../lib/shared-results";
import { usd } from "../../../lib/report-display";

export const alt = "TokenTrim shared monthly savings estimate";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shared = await loadSharedResult(id);
  if (!shared) return new Response(null, { status: 404 });

  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", height: "100%", background: "#edf3ef", color: "#10291d", padding: 76 }}>
      <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 4, color: "#065738" }}>METERLINE / TOKENTRIM</div>
      <div style={{ fontSize: 104, fontWeight: 700, marginTop: 32 }}>{usd(shared.estimate.totalSavings)}</div>
      <div style={{ fontSize: 45, fontWeight: 700 }}>Estimated monthly savings</div>
      <div style={{ fontSize: 29, marginTop: 30, color: "#425a4e" }}>{shared.model}</div>
    </div>,
    size,
  );
}
