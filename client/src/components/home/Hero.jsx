// 📁 Hero.jsx
export default function Hero({ story }) {
  if (!story) return null;

  return (
    <section className="hero">
      <img src={story.heroImage?.url} />
      <h1>{story.title}</h1>
      <p>{story.summary}</p>
    </section>
  );
}



