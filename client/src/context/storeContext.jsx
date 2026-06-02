// 📁 src/context/storeContext.jsx
import { createContext, useState } from "react";

const storeContext = createContext();

export const StoreProvider = ({ children }) => {
  const [token, setToken] = useState(
    localStorage.getItem("newsToken") || null
  );

  return (
    <storeContext.Provider value={{ token, setToken }}>
      {children}
    </storeContext.Provider>
  );
};

export default storeContext;
