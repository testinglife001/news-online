"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { isAuthorFollowed, toggleFollowAuthor } from "@/lib/utils";

export default function FollowButton({ authorName }) {
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    setFollowing(isAuthorFollowed(authorName));
  }, [authorName]);

  const handleClick = () => {
    const updated = toggleFollowAuthor(authorName);
    setFollowing(updated.includes(authorName));
  };

  return (
    <button
      onClick={handleClick}
      className={cn(
        "px-4 py-1.5 text-xs font-bold rounded-full border transition-colors",
        following
          ? "bg-accent text-white border-accent hover:bg-accent-dark"
          : "bg-paper text-muted border-line hover:text-accent hover:border-accent/30"
      )}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}
