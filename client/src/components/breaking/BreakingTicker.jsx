// components/breaking/BreakingTicker.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import { base_url } from "../../config/config";
import { Link } from "react-router-dom";
import "./breaking.css";

export default function BreakingTicker() {
  const [items, setItems] = useState([]);

  const loadBreaking = async () => {
    const res = await axios.get(`${base_url}/api/breaking`);
    setItems(res.data);
  };

  useEffect(() => {
    loadBreaking();
    const interval = setInterval(loadBreaking, 30000); // auto refresh 30s
    return () => clearInterval(interval);
  }, []);

  if (!items.length) return null;

  return (
    <div className="breaking-bar">
      <div className="live-badge">
        <span className="pulse"></span>
        LIVE
      </div>

      <div className="ticker">
        <div className="ticker-track">
          {items.map((item, i) => (
            <Link key={i} to={`/reports/${item.slug}`}>
              {item.title}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
