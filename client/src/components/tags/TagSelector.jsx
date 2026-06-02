// 📁 src/components/tags/TagSelector.jsx

import { useState, useEffect } from "react";
import axios from "axios";
import { base_url } from "../../config/config";

export default function TagSelector({ value = [], onChange }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (!query) return setSuggestions([]);
    const fetchTags = async () => {
      const res = await axios.get(`${base_url}/api/tags/search?q=${query}`);
      setSuggestions(res.data);
    };
    fetchTags();
  }, [query]);

  const addTag = (tag) => {
    if (!value.includes(tag)) onChange([...value, tag]);
    setQuery("");
    setSuggestions([]);
  };

  const removeTag = (tag) => onChange(value.filter(t => t !== tag));

  return (
    <div>
      <div>
        {value.map((t, i) => (
          <span key={i} onClick={() => removeTag(t)} style={{ marginRight: 4, cursor: "pointer" }}>
            {t} ×
          </span>
        ))}
      </div>
      <input
        placeholder="Search tags..."
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <div>
        {suggestions.map((s, i) => (
          <div key={i} onClick={() => addTag(s)}>{s}</div>
        ))}
      </div>
    </div>
  );
}
