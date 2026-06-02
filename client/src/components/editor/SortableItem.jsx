// 1️⃣ SortableItem.jsx (DnD wrapper for blocks)
// 📁 src/components/editor/SortableItem.jsx
import { createContext, useContext } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const SortableHandleContext = createContext(null);

export default function SortableItem({ id, children }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <SortableHandleContext.Provider value={{ attributes, listeners }}>
      <div ref={setNodeRef} style={style}>
        {children}
      </div>
    </SortableHandleContext.Provider>
  );
}

export function SortableDragHandle({ children, className = "", style = {} }) {
  const handle = useContext(SortableHandleContext);

  return (
    <button
      type="button"
      className={className}
      style={{ cursor: "grab", ...style }}
      {...(handle?.attributes || {})}
      {...(handle?.listeners || {})}
    >
      {children}
    </button>
  );
}
