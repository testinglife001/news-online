"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { BookmarkList } from "@/components/ui/BookmarkButton";

export default function SavedPage() {
  return (
    <div className="py-9">
      <div className="max-w-container mx-auto w-[calc(100%-32px)]">
        <div className="max-w-2xl">
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-6">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">Saved</h1>
          </div>

          <BookmarkList />

          <div className="mt-10 pt-6 border-t border-line">
            <p className="text-muted text-sm">
              Browse{" "}
              <Link href="/news" className="text-accent font-bold hover:underline">
                News
              </Link>
              ,{" "}
              <Link href="/reports" className="text-accent font-bold hover:underline">
                Reports
              </Link>
              , or{" "}
              <Link href="/contents" className="text-accent font-bold hover:underline">
                Contents
              </Link>{" "}
              to bookmark articles.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
