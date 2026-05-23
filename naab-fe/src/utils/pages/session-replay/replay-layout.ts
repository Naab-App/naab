import type { Replayer } from 'rrweb';

export function applySessionReplayLayout(params: {
  host: HTMLElement;
  root: HTMLElement;
  replayer: Replayer;
  width: number;
  height: number;
}): void {
  const { host, root, replayer, width, height } = params;
  const availableWidth = Math.max(host.clientWidth, 1);
  const availableHeight = Math.max(host.clientHeight, 1);
  const scale = Math.min(availableWidth / width, availableHeight / height);
  const scaledWidth = width * scale;
  const scaledHeight = height * scale;

  root.style.width = `${scaledWidth}px`;
  root.style.height = `${scaledHeight}px`;
  replayer.wrapper.style.width = `${width}px`;
  replayer.wrapper.style.height = `${height}px`;
  replayer.wrapper.style.transform = `scale(${scale})`;
  replayer.wrapper.style.transformOrigin = 'top left';
  replayer.iframe.style.width = `${width}px`;
  replayer.iframe.style.height = `${height}px`;
  replayer.iframe.style.border = '0';
  replayer.iframe.style.pointerEvents = 'none';
}
