// 📁 LiveStrip.jsx
export default function LiveStrip({ data = [] }) {
  return (
    <div>
      {data.map(l => (
        <div key={l._id}>
          <h3>{l.title}</h3>
        </div>
      ))}
    </div>
  );
}

