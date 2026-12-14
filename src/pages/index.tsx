import React, {useEffect} from 'react';

// Docusaurus can route here from a blog or docs page without fetching the
// static homepage document. Load that document to start the cinematic runtime.
export default function CinematicHome(): React.ReactElement {
  useEffect(() => { window.location.reload(); }, []);
  return <main><a href="/">Horonom</a></main>;
}
