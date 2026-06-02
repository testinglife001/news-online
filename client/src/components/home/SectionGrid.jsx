// 📁 SectionGrid.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import { base_url } from "../../config/config";

export default function SectionGrid({ title, category }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    axios.get(`${base_url}/api/home/section/${category}`)
      .then(res => setItems(res.data));
  }, [category]);

  return (
    <section>
      <h2>{title}</h2>
      <div className="grid">
        {items.map(i => (
          <div key={i._id}>
            <img src={i.heroImage?.url} />
            <p>{i.title}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

