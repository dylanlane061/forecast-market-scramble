// Artifact build only: Phaser comes from the CDN script tag as window.Phaser.
const P = (window as unknown as { Phaser: typeof import('phaser') }).Phaser;
export default P;
