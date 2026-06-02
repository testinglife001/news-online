// 📁 TopStories.jsx
export default function TopStories({ data = [] }) {
  return (
    <section>
      {data.map(s => (
        <div key={s._id}>
          <img src={s.heroImage?.url} />
          <h4>{s.title}</h4>
        </div>
      ))}
    </section>
  );
}

