// components/navbar/StickyCategoryBar.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import { base_url } from "../../config/config";
import "./sticky.css";

export default function StickyCategoryBar() {
  const [categories, setCategories] = useState([]);
  const [active, setActive] = useState("");

  useEffect(() => {
    axios
      .get(`${base_url}/api/cms/home/public`)
      .then((res) => {
        const sections = Array.isArray(res.data?.sections) ? res.data.sections : [];
        const cmsSections = sections
          .filter((section) => section.isActive !== false)
          .map((section) => ({
            _id: section._id,
            name: section.title,
            slug: section.key,
          }));
        if (cmsSections.length) setCategories(cmsSections);
        else return axios.get(`${base_url}/api/categories/public`).then((fallback) => setCategories(fallback.data || []));
      })
      .catch(() => {
        axios.get(`${base_url}/api/categories/public`).then((res) => setCategories(res.data || []));
      });
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll("section[data-slug]");
      sections.forEach(section => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 100 && rect.bottom >= 100) {
          setActive(section.dataset.slug);
        }
      });
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="sticky-bar">
      {categories.map(cat => (
        <a
          key={cat._id}
          href={`#${cat.slug}`}
          className={active === cat.slug ? "active" : ""}
        >
          {cat.name}
        </a>
      ))}
    </div>
  );
}
