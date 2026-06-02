// 📁 components/navbar/MegaDropdown.jsx

import { Link } from "react-router-dom";

const resolveHref = (item = {}) => {
  if (item.type === "page") return `/${item.pageKey === "home" ? "" : item.pageKey || ""}`;
  if (item.type === "category") return `/${item.category?.slug || item.category || item.url || ""}`;
  if (item.type === "subcategory") return `/${item.subCategory?.slug || item.subCategory || item.url || ""}`;
  if (item.type === "tag") return `/tag/${item.tag?.slug || item.tag || ""}`;
  return item.url || `/${item.slug || ""}`;
};

export default function MegaDropdown({ subItems }) {
  const columns = {};

  subItems.forEach(item => {
    const column = item.column || 1;
    if (!columns[column]) columns[column] = [];
    columns[column].push(item);
  });

  return (
    <div className="mega-dropdown">
      {Object.keys(columns).map(col => (
        <div key={col} className="mega-column">
          {columns[col].filter((sub) => sub.visible !== false).map((sub, i) => (
            <Link key={i} to={resolveHref(sub)}>
              {sub.label || sub.title}
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}
