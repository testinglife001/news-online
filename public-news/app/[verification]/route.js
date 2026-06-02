import { getVerificationFiles } from "@/lib/webmasterVerification";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  const { verification } = await params;
  const file = getVerificationFiles().find((entry) => entry.name === verification);

  if (!file) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(file.body, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
