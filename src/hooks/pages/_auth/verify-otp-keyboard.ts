interface OtpBackspaceChangeOptions {
  code: string;
  cursorIndex: number;
  otpLength: number;
}

interface OtpBackspaceChange {
  code: string;
  cursorIndex: number;
}

interface OtpSlotReachabilityOptions {
  code: string;
  index: number;
  otpLength: number;
}

function clampCursorIndex(cursorIndex: number, otpLength: number): number {
  return Math.min(Math.max(cursorIndex, 0), otpLength);
}

export function isOtpSlotReachable(
  options: OtpSlotReachabilityOptions
): boolean {
  if (options.index < 0 || options.index >= options.otpLength) {
    return false;
  }

  return options.index <= Math.min(options.code.length, options.otpLength - 1);
}

export function resolveOtpBackspaceChange(
  options: OtpBackspaceChangeOptions
): OtpBackspaceChange | null {
  const cursorIndex = clampCursorIndex(options.cursorIndex, options.otpLength);
  const currentIndex = Math.min(cursorIndex, options.otpLength - 1);

  if (currentIndex < options.code.length && options.code[currentIndex]) {
    return {
      code:
        options.code.slice(0, currentIndex) +
        options.code.slice(currentIndex + 1),
      cursorIndex: currentIndex
    };
  }

  const previousIndex = cursorIndex - 1;
  if (previousIndex < 0 || previousIndex >= options.code.length) {
    return null;
  }

  return {
    code:
      options.code.slice(0, previousIndex) +
      options.code.slice(previousIndex + 1),
    cursorIndex: previousIndex
  };
}
