import { cn } from '@/utils/common/cn';

interface NaabLogoProps {
  className?: string;
  containerClassName?: string;
  size: number;
}

const WIDTH_HEIGHT_RATIO = 0.554347826;

export function NaabLogo(props: NaabLogoProps) {
  return (
    <div className={props.containerClassName}>
      <svg
        width={props.size}
        height={props.size * WIDTH_HEIGHT_RATIO}
        viewBox="0 0 736 408"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(props.className, 'text-primary')}
      >
        <path
          d="M735.174 361.934V407.17L508.979 260.142H192.28L0 67.8616V22.6261L226.211 169.654H542.91L735.174 361.934Z"
          fill="currentColor"
        />
        <path
          d="M350.63 282.768H384.561L294.073 361.935L429.796 384.561L407.17 407.17H124.419"
          fill="currentColor"
        />
        <path
          d="M124.419 90.4878L11.3047 19.4757L33.9309 0L101.793 56.557L124.419 90.4878Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
