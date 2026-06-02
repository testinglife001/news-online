"use client";

import { useEffect, useRef, useState } from "react";

const RECAPTCHA_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_KEY;

export default function RecaptchaWidget({ onToken }) {
  const containerRef = useRef(null);
  const [ready, setReady] = useState(false);
  const widgetId = useRef(null);

  useEffect(() => {
    if (!RECAPTCHA_KEY) return;
    if (window.grecaptcha) {
      setReady(true);
      return;
    }
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=explicit`;
    script.async = true;
    script.defer = true;
    script.onload = () => setReady(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!ready || !containerRef.current || !RECAPTCHA_KEY) return;
    if (widgetId.current !== null) return;
    widgetId.current = window.grecaptcha.render(containerRef.current, {
      sitekey: RECAPTCHA_KEY,
      callback: (token) => onToken?.(token),
      "expired-callback": () => onToken?.(null),
    });
  }, [ready, onToken]);

  if (!RECAPTCHA_KEY) return null;

  return <div ref={containerRef} className="mb-4" />;
}
