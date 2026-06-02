// src/pages/Home.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import { base_url } from "../config/config";

import Hero from "../components/home/Hero";
import BreakingStrip from "../components/home/BreakingStrip";
import LiveStrip from "../components/home/LiveStrip";
import TopStories from "../components/home/TopStories";
import SectionGrid from "../components/home/SectionGrid";

export default function Home() {
  const [data, setData] = useState(null);

  useEffect(() => {
    axios.get(`${base_url}/api/home/feed`)
      .then(res => setData(res.data));
  }, []);

  if (!data) return null;

  return (
    <>

      {/*
      <BreakingTicker />
       rest of homepage */}

      <BreakingStrip data={data.breaking} />
      <Hero story={data.hero} />
      <LiveStrip data={data.live} />
      <TopStories data={data.top} />



      <SectionGrid title="US & Canada" category="us" />
      <SectionGrid title="More World News" category="world" />
      <SectionGrid title="Business" category="business" />
      <SectionGrid title="Sport" category="sport" />
    </>
  );
}

