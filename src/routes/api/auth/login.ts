import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/auth/login')({server:{handlers:{POST:async({request})=>{const {authAction}=await import('@/lib/game-auth.server');return authAction(request,'login');}}}});
