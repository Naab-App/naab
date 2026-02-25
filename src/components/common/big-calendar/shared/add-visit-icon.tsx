import { memo } from 'react';

const AddVisitIconComponent = ({
  className
}: {
  className?: string;
}) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 256 256"
    fill="currentColor"
    className={className}
    aria-hidden
  >
    <path d="M224 128a8 8 0 0 0-8-8h-80V40a8 8 0 0 0-16 0v80H40a8 8 0 0 0 0 16h80v80a8 8 0 0 0 16 0v-80h80a8 8 0 0 0 8-8z" />
  </svg>
);

export const AddVisitIcon = memo(AddVisitIconComponent);
