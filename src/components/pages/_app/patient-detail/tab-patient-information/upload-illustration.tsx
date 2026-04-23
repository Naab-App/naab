import { cn } from '@/utils/common/cn';

interface UploadIllustrationProps {
  className?: string;
}

export function UploadIllustration(props: UploadIllustrationProps) {
  return (
    <div className={cn('relative w-28 shrink-0', props.className)}>
      <svg
        aria-label="Upload illustration"
        className="block h-auto w-fit max-w-fit"
        fill="none"
        viewBox="8 12 84 62"
        xmlns="http://www.w3.org/2000/svg"
      >
        <title>Upload File Illustration</title>
        <circle
          className="stroke-border-default"
          cx="50"
          cy="43"
          r="31"
          strokeDasharray="4 4"
          strokeWidth="2"
        />
        <path
          className="fill-primary/10 stroke-primary"
          d="M30 35H70C75 35 75 40 75 40V65C75 70 70 70 70 70H30C25 70 25 65 25 65V40C25 35 30 35 30 35Z"
          strokeWidth="2"
        />
        <path
          className="stroke-primary"
          d="M30 35C30 35 35 35 40 35C45 35 45 30 50 30C55 30 55 35 60 35C65 35 70 35 70 35"
          fill="none"
          strokeWidth="2"
        />
        <g className="animate-upload-arrow-float">
          <line
            className="stroke-primary"
            strokeLinecap="round"
            strokeWidth="2"
            x1="50"
            x2="50"
            y1="45"
            y2="60"
          />
          <polyline
            className="stroke-primary"
            fill="none"
            points="42,52 50,45 58,52"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
        </g>
      </svg>
    </div>
  );
}
