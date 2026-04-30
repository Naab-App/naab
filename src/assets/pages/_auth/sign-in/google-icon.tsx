import { useId } from 'react';

interface GoogleIconProps {
  size?: number;
  className?: string;
  'aria-label'?: string;
}

const WIDTH = 17;
const HEIGHT = 16;

export function GoogleIcon(props: GoogleIconProps) {
  const clipId = useId();
  const size = props.size ?? WIDTH;
  const height = (size / WIDTH) * HEIGHT;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={height}
      viewBox="0 0 17 16"
      fill="none"
      className={props.className}
      role={props['aria-label'] ? 'img' : undefined}
      aria-label={props['aria-label']}
    >
      <g clipPath={`url(#${clipId})`}>
        <path
          d="M8.5 6.54541V9.6436H12.8054C12.6164 10.64 12.049 11.4836 11.1981 12.0509L13.7945 14.0655C15.3072 12.6691 16.18 10.6182 16.18 8.18185C16.18 7.61459 16.1291 7.06909 16.0345 6.5455L8.5 6.54541Z"
          fill="#4285F4"
        />
        <path
          d="M4.01625 9.52246L3.43067 9.97071L1.35791 11.5852C2.67427 14.1961 5.37225 15.9998 8.4995 15.9998C10.6594 15.9998 12.4703 15.287 13.794 14.0653L11.1976 12.0507C10.4849 12.5307 9.57582 12.8216 8.4995 12.8216C6.41951 12.8216 4.65229 11.418 4.01952 9.52708L4.01625 9.52246Z"
          fill="#00B432"
        />
        <path
          d="M1.35812 4.41455C0.812695 5.49087 0.5 6.70543 0.5 7.99996C0.5 9.29448 0.812695 10.509 1.35812 11.5854C1.35812 11.5926 4.01998 9.51991 4.01998 9.51991C3.85998 9.03991 3.76541 8.53085 3.76541 7.99987C3.76541 7.46889 3.85998 6.95984 4.01998 6.47984L1.35812 4.41455Z"
          fill="#FBBC05"
        />
        <path
          d="M8.49966 3.18545C9.67786 3.18545 10.7251 3.59271 11.5615 4.37818L13.8524 2.0873C12.4633 0.792777 10.6597 0 8.49966 0C5.37242 0 2.67427 1.79636 1.35791 4.41455L4.01969 6.48001C4.65238 4.58908 6.41968 3.18545 8.49966 3.18545Z"
          fill="#DC2626"
        />
      </g>
      <defs>
        <clipPath id={clipId}>
          <rect
            width="16"
            height="16"
            fill="white"
            transform="translate(0.5)"
          />
        </clipPath>
      </defs>
    </svg>
  );
}
