const MEASUREMENT_ELEMENT_ID = 'text-measurement-element';

export function measureTextWidth(
  text: string,
  classNames: string
): number {
  let measureElement = document.getElementById(
    MEASUREMENT_ELEMENT_ID
  ) as HTMLParagraphElement | null;

  if (!measureElement) {
    measureElement = document.createElement('p');
    measureElement.id = MEASUREMENT_ELEMENT_ID;
    measureElement.style.position = 'absolute';
    measureElement.style.visibility = 'hidden';
    measureElement.style.height = 'auto';
    measureElement.style.width = 'auto';
    measureElement.style.whiteSpace = 'nowrap';
    measureElement.style.pointerEvents = 'none';
    document.body.appendChild(measureElement);
  }

  measureElement.className = classNames;
  measureElement.textContent = text;

  const width = measureElement.offsetWidth;

  return width;
}

export function isTextTruncated(
  text: string,
  classNames: string,
  maxWidth: number
): boolean {
  const actualWidth = measureTextWidth(text, classNames);
  return actualWidth > maxWidth;
}
