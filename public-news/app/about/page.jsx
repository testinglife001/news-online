import Breadcrumb from "@/components/ui/Breadcrumb";
import { site } from "@/lib/site";

export const metadata = {
  title: "About Us",
  description: "Learn more about News Online — our mission, team, and story.",
};

export default function AboutPage() {
  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <Breadcrumb items={[{ name: "Home", url: site.url }, { name: "About", url: `${site.url}/about` }]} />

        <div className="max-w-3xl mx-auto mt-8 space-y-8">
          <div>
            <p className="text-accent text-xs font-black tracking-[.12em] uppercase mb-2">About</p>
            <h1 className="font-serif text-[clamp(36px,6vw,56px)] leading-[.96] m-0">About {site.name}</h1>
          </div>

          <div className="prose prose-sm max-w-none text-ink/80 leading-relaxed space-y-5">
            <p className="text-lg leading-relaxed">
              {site.name} is a public newsroom platform dedicated to delivering timely, accurate, and
              engaging journalism. We cover a wide range of topics including current events, in-depth
              reports, feature articles, and image-rich stories optimized for discovery.
            </p>

            <h2 className="font-serif text-2xl font-bold text-ink mt-10 mb-4">Our Mission</h2>
            <p>
              Our mission is to make quality journalism accessible to everyone. We believe in the
              power of well-researched stories to inform, inspire, and drive positive change in
              communities around the world.
            </p>

            <h2 className="font-serif text-2xl font-bold text-ink mt-10 mb-4">What We Cover</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>News</strong> — Breaking stories and current events from around the globe.</li>
              <li><strong>Reports</strong> — In-depth investigative journalism and special features.</li>
              <li><strong>Articles</strong> — Thoughtful analysis, opinion pieces, and feature stories.</li>
              <li><strong>Videos</strong> — Multimedia storytelling and video reports.</li>
            </ul>

            <h2 className="font-serif text-2xl font-bold text-ink mt-10 mb-4">Our Team</h2>
            <p>
              Our team consists of experienced journalists, editors, photographers, and digital
              media specialists committed to upholding the highest standards of journalism.
            </p>

            <h2 className="font-serif text-2xl font-bold text-ink mt-10 mb-4">Contact Us</h2>
            <p>
              Have a story tip, feedback, or inquiry? We&apos;d love to hear from you. Visit our{" "}
              <a href="/contact" className="text-accent underline decoration-accent/30 hover:decoration-accent transition-all">
                Contact page
              </a>{" "}
              to get in touch.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
