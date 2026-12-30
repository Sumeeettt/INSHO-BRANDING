import type { APIRoute } from 'astro';
import sceneDocument from '../components/codrops/slideshow-animations/scene-document';
import reference from '../assets/features/design-slide-reference.png?inline';
import elements from '../assets/features/design-slide-elements.png?inline';
import direction from '../assets/features/design-slide-direction.png?inline';

const embeddedScene = sceneDocument
  .replace('/images/features/design-slide-reference.png', reference)
  .replace('/images/features/design-slide-elements.png', elements)
  .replace('/images/features/design-slide-direction.png', direction);

export const GET: APIRoute = () => new Response(embeddedScene, {
  headers: { 'Content-Type': 'text/html; charset=utf-8' },
});
