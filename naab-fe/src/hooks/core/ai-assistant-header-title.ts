import { useLayoutEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import {
  AI_ASSISTANT_TITLE_REVEAL_OPACITY_TRANSITION,
  AI_ASSISTANT_TITLE_REVEAL_WIDTH_TRANSITION
} from '@/constants/core/ai-assistant-panel-layout';

export function useAiAssistantHeaderTitle(
  title: string,
  placeholder: string,
  canAnimate: boolean
) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const measurerRef = useRef<HTMLSpanElement>(null);
  const previousTitleRef = useRef(title);
  const reducedMotion = useReducedMotion();
  const [isRevealing, setIsRevealing] = useState(false);

  useLayoutEffect(() => {
    const previousTitle = previousTitleRef.current;
    previousTitleRef.current = title;

    const isReveal =
      canAnimate &&
      previousTitle === placeholder &&
      title !== placeholder &&
      title.length > 0;
    if (!isReveal || reducedMotion) {
      return;
    }

    const wrapper = wrapperRef.current;
    const text = textRef.current;
    if (!wrapper || !text) {
      return;
    }

    const fromWidth = measurerRef.current?.offsetWidth ?? 0;
    const toWidth = text.scrollWidth;
    if (toWidth <= 0) {
      return;
    }

    setIsRevealing(true);
    wrapper.style.width = `${fromWidth}px`;
    text.style.opacity = '0';

    const widthControls = animate(
      wrapper,
      { width: [`${fromWidth}px`, `${toWidth}px`] },
      AI_ASSISTANT_TITLE_REVEAL_WIDTH_TRANSITION
    );
    const opacityControls = animate(
      text,
      { opacity: [0, 1] },
      AI_ASSISTANT_TITLE_REVEAL_OPACITY_TRANSITION
    );

    let cancelled = false;
    void widthControls.then(() => {
      if (cancelled) {
        return;
      }
      wrapper.style.width = '';
      text.style.opacity = '';
      setIsRevealing(false);
    });

    return () => {
      cancelled = true;
      widthControls.stop();
      opacityControls.stop();
      wrapper.style.width = '';
      text.style.opacity = '';
      setIsRevealing(false);
    };
  }, [title, placeholder, canAnimate, reducedMotion]);

  return { wrapperRef, textRef, measurerRef, isRevealing };
}
