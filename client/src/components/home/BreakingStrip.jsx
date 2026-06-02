// 📁 BreakingStrip.jsx
export default function BreakingStrip({ data = [] }) {
  return (
    <div className="breaking">
      LIVE
      {data.map(b => (
        <span key={b._id}>{b.title}</span>
      ))}
    </div>
  );
}



