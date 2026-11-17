// "Install app": Chrome and Edge hand the page an install prompt it may show
// later; Safari on iPhone has no prompt, so Settings shows the two taps instead.
import { useSyncExternalStore } from 'react';

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}

let prompt: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    prompt = e as InstallPrompt;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    notify();
  });
}

/** 'prompt': the browser can install now. 'ios': Safari on iPhone or iPad, installed by hand. null: installed already or not supported. */
function state(): 'prompt' | 'ios' | null {
  if (prompt) return 'prompt';
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
  // iPadOS reports itself as a Mac, so touch support tells them apart.
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && !standalone ? 'ios' : null;
}

export function useInstall() {
  const can = useSyncExternalStore((cb) => (listeners.add(cb), () => listeners.delete(cb)), state);
  return { can, install: () => void prompt?.prompt() };
}
