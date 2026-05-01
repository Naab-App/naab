interface OtpBackspaceChangeOptions {
  otpSlots: string[];
  cursorIndex: number;
  otpLength: number;
}

interface OtpBackspaceChange {
  otpSlots: string[];
  cursorIndex: number;
}

interface OtpSlotReachabilityOptions {
  index: number;
  otpLength: number;
}

function clampCursorIndex(cursorIndex: number, otpLength: number): number {
  return Math.min(Math.max(cursorIndex, 0), otpLength);
}

export function isOtpSlotReachable(
  options: OtpSlotReachabilityOptions
): boolean {
  return options.index >= 0 && options.index < options.otpLength;
}

export function resolveOtpBackspaceChange(
  options: OtpBackspaceChangeOptions
): OtpBackspaceChange | null {
  const cursorIndex = clampCursorIndex(options.cursorIndex, options.otpLength);
  const currentIndex = Math.min(cursorIndex, options.otpLength - 1);
  const nextSlots = options.otpSlots.slice(0, options.otpLength);

  if (nextSlots[currentIndex]) {
    nextSlots[currentIndex] = '';

    return {
      otpSlots: nextSlots,
      cursorIndex: currentIndex
    };
  }

  const previousIndex = cursorIndex - 1;
  if (previousIndex < 0) {
    return null;
  }

  nextSlots[previousIndex] = '';

  return {
    otpSlots: nextSlots,
    cursorIndex: previousIndex
  };
}
