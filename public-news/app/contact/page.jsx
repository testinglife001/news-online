import Breadcrumb from "@/components/ui/Breadcrumb";
import ContactForm from "@/components/ui/ContactForm";
import { site } from "@/lib/site";

export const metadata = {
  title: "Contact Us",
  description: "Get in touch with the News Online team.",
};

export default function ContactPage() {
  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Breadcrumb items={[{ name: "Home", url: site.url }, { name: "Contact", url: `${site.url}/contact` }]} />

        <div className="max-w-3xl mx-auto mt-8">
          <div className="mb-8">
            <p className="text-accent text-xs font-black tracking-[.12em] uppercase mb-2">Contact</p>
            <h1 className="font-serif text-[clamp(36px,6vw,56px)] leading-[.96] m-0">Get in Touch</h1>
            <p className="text-muted text-lg mt-3 leading-relaxed">
              Have a question, story tip, or feedback? Send us a message and we&apos;ll get back to you.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-10">
            <ContactForm />

            <aside className="space-y-6 text-sm text-muted leading-relaxed">
              <div>
                <h3 className="font-bold text-ink mb-1">Email</h3>
                <p>contact@{site.name.toLowerCase().replace(/\s+/g, "")}.com</p>
              </div>
              <div>
                <h3 className="font-bold text-ink mb-1">Response Time</h3>
                <p>We typically respond within 24–48 hours during business days.</p>
              </div>
              <div>
                <h3 className="font-bold text-ink mb-1">Press Inquiries</h3>
                <p>For press-related matters, please use the contact form with &ldquo;Press&rdquo; in the subject line.</p>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
