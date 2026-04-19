const DEFAULT_BLOCK_SIZE = 22;
const DEFAULT_GAP = 3;
const defaultShowXAxisLabel = () => true;

const getNiceStep = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) {
    return 1;
  }

  const exponent = Math.floor(Math.log10(value));
  const base = 10 ** exponent;
  const fraction = value / base;

  if (fraction <= 1) return base;
  if (fraction <= 2) return 2 * base;
  if (fraction <= 2.5) return 2.5 * base;
  if (fraction <= 5) return 5 * base;

  return 10 * base;
};

const calculateBlockScale = (maxValue: number) => {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { blockValue: 1, maxBlocks: 1 };
  }

  const targetBlocks = 12;
  const maxBlocksAllowed = 14;
  let blockValue = getNiceStep(maxValue / targetBlocks);
  let maxBlocks = Math.ceil(maxValue / blockValue);

  if (maxBlocks > maxBlocksAllowed) {
    blockValue = getNiceStep(maxValue / maxBlocksAllowed);
    maxBlocks = Math.ceil(maxValue / blockValue);
  }

  return { blockValue, maxBlocks };
};
