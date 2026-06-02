"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { BookmarkList } from "@/components/ui/BookmarkButton";
import { getFollowedAuthors } from "@/lib/utils";

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [followedAuthors, setFollowedAuthors] = useState([]);

  useEffect(() => {
    setFollowedAuthors(getFollowedAuthors());
  }, []);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-muted text-sm">
        Loading...
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="max-w-container mx-auto w-[calc(100%-32px)] py-12">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-serif text-2xl">My Profile</h1>
            <p className="text-muted text-sm mt-1">{user.email}</p>
          </div>
          <button
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="px-4 py-2 border border-line rounded-lg text-sm font-bold text-muted hover:text-rose hover:border-rose/30 transition-colors"
          >
            Sign Out
          </button>
        </div>

        <div className="border-t border-line pt-8">
          {followedAuthors.length > 0 && (
            <div className="mb-8">
              <div className="flex items-baseline gap-2.5 border-b-2 border-ink pb-2.5 mb-4">
                <span className="w-1 h-4 bg-accent rounded-full shrink-0" />
                <h2 className="font-serif text-xl m-0">
                  Followed Authors ({followedAuthors.length})
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {followedAuthors.map((name) => (
                  <Link
                    key={name}
                    href={`/author/${name.toLowerCase().replace(/\s+/g, "-")}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-line rounded-full text-xs font-bold text-muted hover:text-accent hover:border-accent/30 transition-colors"
                  >
                    {name}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <BookmarkList />
        </div>

        <div className="mt-8 text-center">
          <Link href="/" className="text-sm text-accent font-bold hover:underline">
            &larr; Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
