import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/auth/me')({server:{handlers:{GET:async({request})=>{const {authAction}=await import('@/lib/game-auth.server');return authAction(request,'me');}}}});
