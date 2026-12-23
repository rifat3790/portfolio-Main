import Link from 'next/link';
import { Go } from './_ui/bits';
import Wide from './_ui/Wide';

export default function NotFound() {
  return (
    <section className="wrap page lost">
      <Wide as="h1" text="This page is sold out" live />
      <p className="lede">The link may be old, or the project or article was removed.</p>
      <div className="actions"><Link href="/work" className="btn btn-main"><Go>See projects</Go></Link><Link href="/" className="btn btn-quiet">Go home</Link></div>
    </section>
  );
}
