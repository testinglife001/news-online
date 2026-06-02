// components/navbar/BBCNavbar.jsx
// 📁 components/navbar/BBCNavbar.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import { base_url } from "../../config/config";
import { Link, useLocation } from "react-router-dom";
import MegaDropdown from "./MegaDropdown";
import "./bbc-navbar.css";
import { resolveCmsHref } from "../cms/CMSPublicPreview";

export default function BBCNavbar() {
  const [navItems, setNavItems] = useState([]);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const location = useLocation();

  useEffect(() => {
    axios
      .get(`${base_url}/api/cms/navigation/public?location=header`)
      .then((res) => {
        const items = Array.isArray(res.data?.items) ? res.data.items : [];
        setNavItems(items.filter((item) => item.visible !== false));
      })
      .catch(() => {
        axios.get(`${base_url}/api/navigation`).then((res) => setNavItems(res.data || []));
      });
  }, []);

  return (
    <header className="bbc-header">
      <div className="bbc-topbar">
        <div className="bbc-logo">BBC</div>
        <div className="bbc-auth">
          <span>Register</span>
          <span>Sign In</span>
        </div>
      </div>

      <nav className="bbc-nav">
        {navItems.map((item, i) => (
          <div
            key={i}
            className="nav-item"
            onMouseEnter={() => setActiveDropdown(i)}
            onMouseLeave={() => setActiveDropdown(null)}
          >
            <Link
              to={resolveCmsHref(item)}
              className={
                location.pathname === resolveCmsHref(item) ? "active" : ""
              }
            >
              {item.label || item.title}
            </Link>

            {(item.children?.length > 0 || item.subItems?.length > 0) && activeDropdown === i && (
              <MegaDropdown subItems={item.children || item.subItems} />
            )}
          </div>
        ))}
      </nav>
    </header>
  );
}









/*
import { useEffect,useState } from "react"
import axios from "axios"
import { base_url } from "../../config/config"
import "./bbcnav.css"

export default function BBCNavbar(){

  const [items,setItems]=useState([])

  useEffect(()=>{
    axios.get(`${base_url}/api/navigation/header`)
      .then(res=>setItems(res.data))
  },[])

  return(
    <nav className="bbc-nav">

      <div className="nav-logo">BBC</div>

      <ul className="nav-main">
        {items.map((item,i)=>(
          <li key={i} className="nav-item">

            <a href={item.link}>{item.title}</a>

            {item.children?.length>0 &&(
              <div className="mega">

                <div className="mega-grid">
                  {item.children.map((c,ci)=>(
                    <a key={ci} href={c.link}>
                      {c.title}
                    </a>
                  ))}
                </div>

              </div>
            )}

          </li>
        ))}
      </ul>

    </nav>
  )
}
*/

