import { notFound } from 'next/navigation';

/** Unknown addresses get the site's own 404 page. */
export default function UnknownPage() {
  notFound();
}
