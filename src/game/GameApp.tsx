import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SMASHDOWN_MARKUP } from './markup.js';
import { decorateMapButtons, decorateMenu, installPixelTextures } from './pixelMenu.js';

let gameElement: HTMLDivElement | undefined;
let startup: Promise<void> | undefined;
export default function GameApp() {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const target = container.current;
    if (!target) return;
    if (!gameElement) {
      gameElement = document.createElement('div');
      gameElement.innerHTML = SMASHDOWN_MARKUP;
    }
    target.append(gameElement);
    if (!startup) {
      startup = import('./smashdown.js').then(({ bootSmashdown }) => {
        installPixelTextures();
        decorateMenu();
        bootSmashdown();
        decorateMapButtons();
      });
    }
    void startup.catch((error: unknown) => { console.error(error); setFailed(true); });
  }, []);
  return <><div ref={container} className="game-mount" />{failed && <div className="game-error"><h1>SMASHDOWN COULD NOT START</h1><p>Enable hardware acceleration or try another browser.</p><Button onClick={() => window.location.reload()}>Reload game</Button></div>}</>;
}
