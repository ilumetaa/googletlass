import { lazy, Suspense } from 'react';
import { ClientOnly, createFileRoute } from '@tanstack/react-router';
const GameApp = lazy(() => import('@/game/GameApp'));
export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'SMASHDOWN — Voxel Demolition' },
    { name: 'description', content: 'Smash voxel worlds, customize your weapons and gear, and join multiplayer demolition rooms.' },
    { property: 'og:title', content: 'SMASHDOWN — Voxel Demolition' },
    { property: 'og:description', content: 'Voxel demolition with weapons, gear, and multiplayer rooms.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});
function Index() { return <ClientOnly fallback={<div className="game-loading">SMASHDOWN</div>}><Suspense fallback={<div className="game-loading">SMASHDOWN</div>}><GameApp /></Suspense></ClientOnly>; }
