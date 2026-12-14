declare module 'adblock-detect' {
  export default function detectAdblock(callback: (detected: boolean) => void): void;
}
