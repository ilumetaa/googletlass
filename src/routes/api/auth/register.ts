import { createFileRoute } from '@tanstack/react-router';
export const Route = createFileRoute('/api/auth/register')({server:{handlers:{POST:async({request})=>{const {authAction}=await import('@/lib/game-auth.server');return authAction(request,'register');}}}});
