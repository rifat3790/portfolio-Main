'use client';

import { RotateCw } from 'lucide-react';
import { Go } from './_ui/bits';

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="wrap page lost">
      <h1>This page did not load</h1>
      <p className="lede">Something went wrong while fetching the content. Trying again usually helps.</p>
      <div className="actions"><button type="button" className="btn btn-main" onClick={reset}><Go icon={<RotateCw size={18} />}>Try again</Go></button></div>
    </section>
  );
}
