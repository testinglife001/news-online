import Link from "next/link";
import Breadcrumb from "@/components/ui/Breadcrumb";
import { site } from "@/lib/site";

export const metadata = {
  title: "Subscription Confirmed",
  description: "You have successfully subscribed to our newsletter.",
};

async function confirmSubscription(token) {
  if (!token) return null;
  try {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || site.url || "http://localhost:5000";
    const res = await fetch(`${baseUrl}/api/newsletter/confirm?token=${token}`, {
      redirect: "manual",
    });
    if (res.status >= 300 && res.status < 400) return "confirmed";
    const data = await res.json();
    return data.success ? "confirmed" : "error";
  } catch {
    return null;
  }
}

export default async function NewsletterConfirmedPage({ searchParams }) {
  const params = await searchParams;
  const token = params?.token;
  const status = await confirmSubscription(token);

  if (token && status === "error") {
    return (
      <div className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Newsletter", url: `${site.url}/newsletter/confirmed` },
            ]}
          />
          <div className="max-w-lg mx-auto mt-16 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h1 className="font-serif text-[clamp(28px,5vw,40px)] leading-[1] mb-4">Confirmation Failed</h1>
            <p className="text-muted text-lg leading-relaxed mb-8">
              The confirmation link is invalid or expired. Please try subscribing again.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center px-5 py-2.5 bg-accent text-white text-sm font-bold rounded-full hover:bg-accent-dark transition-colors"
              >
                Go Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Breadcrumb
          items={[
            { name: "Home", url: site.url },
            { name: "Newsletter", url: `${site.url}/newsletter/confirmed` },
          ]}
        />
        <div className="max-w-lg mx-auto mt-16 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="font-serif text-[clamp(28px,5vw,40px)] leading-[1] mb-4">You&apos;re Confirmed!</h1>
          <p className="text-muted text-lg leading-relaxed mb-8">
            Thanks for subscribing to our newsletter. You&apos;ll receive the latest stories and
            updates straight to your inbox.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/home"
              className="inline-flex items-center px-5 py-2.5 bg-accent text-white text-sm font-bold rounded-full hover:bg-accent-dark transition-colors"
            >
              Browse Home
            </Link>
            <Link
              href="/news"
              className="inline-flex items-center px-5 py-2.5 border border-line text-muted text-sm font-bold rounded-full hover:text-accent hover:border-accent/30 transition-colors"
            >
              Latest News
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
