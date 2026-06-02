import Breadcrumb from "@/components/ui/Breadcrumb";
import { site } from "@/lib/site";

export const metadata = {
  title: "Privacy Policy",
  description: "Our privacy policy outlines how we collect, use, and protect your personal information.",
};

export default function PrivacyPage() {
  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Breadcrumb items={[{ name: "Home", url: site.url }, { name: "Privacy", url: `${site.url}/privacy` }]} />

        <div className="max-w-3xl mx-auto mt-8 prose prose-sm max-w-none text-ink/80 leading-relaxed">
          <p className="text-accent text-xs font-black tracking-[.12em] uppercase mb-2">Privacy</p>
          <h1 className="font-serif text-[clamp(36px,6vw,56px)] leading-[.96] m-0 mb-8">Privacy Policy</h1>

          <p className="text-lg"><em>Last updated: {new Date().toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}</em></p>

          <h2>1. Introduction</h2>
          <p>Welcome to {site.name}. We respect your privacy and are committed to protecting your personal data. This privacy policy explains how we collect, use, and safeguard your information when you visit our website.</p>

          <h2>2. Information We Collect</h2>
          <p>We may collect the following types of information:</p>
          <ul>
            <li><strong>Personal data:</strong> Name, email address, and any information you provide through contact forms or newsletter subscriptions.</li>
            <li><strong>Usage data:</strong> Information about how you interact with our website, including pages visited, time spent, and referring URLs.</li>
            <li><strong>Device data:</strong> Browser type, operating system, and IP address for analytics and security purposes.</li>
          </ul>

          <h2>3. How We Use Your Information</h2>
          <p>We use the collected information to:</p>
          <ul>
            <li>Provide and maintain our service</li>
            <li>Send newsletters and updates (with your consent)</li>
            <li>Respond to your inquiries and feedback</li>
            <li>Improve our website and user experience</li>
            <li>Analyze usage patterns and trends</li>
          </ul>

          <h2>4. Cookies</h2>
          <p>We use cookies and similar tracking technologies to enhance your browsing experience. You can control cookie preferences through your browser settings.</p>

          <h2>5. Data Sharing</h2>
          <p>We do not sell, trade, or rent your personal data to third parties. We may share anonymized aggregate data for analytics purposes.</p>

          <h2>6. Data Security</h2>
          <p>We implement appropriate security measures to protect your personal data from unauthorized access, alteration, or disclosure.</p>

          <h2>7. Your Rights</h2>
          <p>You have the right to:</p>
          <ul>
            <li>Access your personal data</li>
            <li>Request correction or deletion of your data</li>
            <li>Opt out of marketing communications</li>
            <li>Withdraw consent at any time</li>
          </ul>

          <h2>8. Contact</h2>
          <p>If you have questions about this privacy policy, please <a href="/contact" className="text-accent underline decoration-accent/30 hover:decoration-accent transition-all">contact us</a>.</p>
        </div>
      </div>
    </div>
  );
}
