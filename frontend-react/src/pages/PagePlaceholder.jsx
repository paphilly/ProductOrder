export default function PagePlaceholder({ title, description }) {
  return (
    <section className="migration-placeholder">
      <p className="eyebrow">React migration</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  );
}
