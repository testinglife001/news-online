import Breadcrumb from "@/components/ui/Breadcrumb";
import { site } from "@/lib/site";

export const metadata = {
  title: "Terms of Service",
  description: "Our terms of service govern your use of the News Online website and its content.",
};

export default function TermsPage() {
  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Breadcrumb items={[{ name: "Home", url: site.url }, { name: "Terms", url: `${site.url}/terms` }]} />

        <div className="max-w-3xl mx-auto mt-8 prose prose-sm max-w-none text-ink/80 leading-relaxed">
          <p className="text-accent text-xs font-black tracking-[.12em] uppercase mb-2">Terms</p>
          <h1 className="font-serif text-[clamp(36px,6vw,56px)] leading-[.96] m-0 mb-8">Terms of Service</h1>

          <p className="text-lg"><em>Last updated: {new Date().toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" })}</em></p>

          <h2>1. Acceptance of Terms</h2>
          <p>By accessing or using {site.name}, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, you should not use our website.</p>

          <h2>2. Content</h2>
          <p>All content published on {site.name} is for informational purposes only. We strive for accuracy but make no guarantees regarding the completeness or reliability of any content.</p>

          <h2>3. User Conduct</h2>
          <p>You agree not to:</p>
          <ul>
            <li>Use our website for any unlawful purpose</li>
            <li>Attempt to gain unauthorized access to our systems</li>
            <li>Post or transmit harmful or offensive content</li>
            <li>Interfere with the proper functioning of the website</li>
          </ul>

          <h2>4. Intellectual Property</h2>
          <p>Unless otherwise stated, all content on this website — including articles, images, logos, and design — is the property of {site.name} or its licensors and is protected by applicable copyright and intellectual property laws.</p>

          <h2>5. User-Generated Content</h2>
          <p>By submitting comments or other content, you grant us a non-exclusive, royalty-free license to use, reproduce, and display such content. You represent that your submissions do not violate any third-party rights.</p>

          <h2>6. Limitation of Liability</h2>
          <p>{site.name} shall not be liable for any direct, indirect, incidental, or consequential damages arising from your use of or inability to use our website.</p>

          <h2>7. Changes to Terms</h2>
          <p>We reserve the right to modify these terms at any time. Changes will be effective immediately upon posting. Your continued use of the website after changes constitutes acceptance of the new terms.</p>

          <h2>8. Contact</h2>
          <p>If you have any questions about these terms, please <a href="/contact" className="text-accent underline decoration-accent/30 hover:decoration-accent transition-all">contact us</a>.</p>
        </div>
      </div>
    </div>
  );
}
