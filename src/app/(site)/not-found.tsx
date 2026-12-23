import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="wrap page lost">
      <h1>This page does not exist</h1>
      <p className="lede">The link may be old, or the project or article was removed.</p>
      <div className="actions"><Link href="/work" className="btn btn-main">See projects</Link><Link href="/" className="btn btn-quiet">Go home</Link></div>
    </section>
  );
}
