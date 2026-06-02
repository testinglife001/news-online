// 📁 src/components/tags/TagsSelector.jsx

import { useState } from "react";

export default function TagsSelector({ value = [], onChange }) {
  const [input, setInput] = useState("");

  const addTag = () => {
    if (input.trim() && !value.includes(input.trim())) {
      onChange([...value, input.trim()]);
      setInput("");
    }
  };

  const removeTag = (tag) => onChange(value.filter((t) => t !== tag));

  return (
    <div style={{ marginBottom: 16 }}>
      <h3>Tags</h3>
      <div>
        {value.map((tag, i) => (
          <span key={i} style={{ marginRight: 6, padding: "2px 6px", border: "1px solid #ccc", borderRadius: 4 }}>
            {tag} <button type="button" onClick={() => removeTag(tag)}>x</button>
          </span>
        ))}
      </div>
      <input
        placeholder="Add tag"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
      />
      <button type="button" onClick={addTag}>Add Tag</button>
    </div>
  );
}
