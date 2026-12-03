import { toBlob } from 'html-to-image';

export async function shareSlide(root: HTMLElement | null, title: string, slide: number): Promise<'shared' | 'saved' | 'failed'> {
  const canvas = root?.querySelector<HTMLElement>('.slide:last-of-type .canvas');
  if (!canvas) return 'failed';
  canvas.classList.add('sharing');
  try {
    const blob = await toBlob(canvas, { width: 1080, height: canvas.offsetHeight, pixelRatio: 1, style: { transform: 'none' }, filter: (n) => !(n instanceof HTMLElement && n.dataset.noshare !== undefined) });
    if (!blob) return 'failed';
    const name = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${slide}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title, text: `${title} · Lookback` });
        return 'shared';
      } catch (e) {
        if ((e as Error).name === 'AbortError') return 'shared';
      }
    }
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'saved';
  } catch {
    return 'failed';
  } finally {
    canvas.classList.remove('sharing');
  }
}
