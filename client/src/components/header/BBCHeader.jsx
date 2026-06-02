// components/header/BBCHeader.jsx
import { useEffect,useState } from "react"
import axios from "axios"
import { base_url } from "../../config/config"
import "./bbcheader.css"

export default function BBCHeader(){

  const [items,setItems]=useState([])

  useEffect(()=>{
    axios.get(`${base_url}/api/header/navigation`)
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


