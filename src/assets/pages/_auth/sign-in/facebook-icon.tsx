interface FacebookIconProps {
  size?: number;
  className?: string;
  'aria-label'?: string;
}

const WIDTH = 17;
const HEIGHT = 16;

export function FacebookIcon(props: FacebookIconProps) {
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
      <path
        d="M16.5 8C16.5 3.58172 12.9183 0 8.5 0C4.08172 0 0.5 3.58172 0.5 8C0.5 11.993 3.42552 15.3027 7.25 15.9028V10.3125H5.21875V8H7.25V6.2375C7.25 4.2325 8.44438 3.125 10.2717 3.125C11.1467 3.125 12.0625 3.28125 12.0625 3.28125V5.25H11.0537C10.06 5.25 9.75 5.86672 9.75 6.5V8H11.9688L11.6141 10.3125H9.75V15.9028C13.5745 15.3027 16.5 11.993 16.5 8Z"
        fill="#1877F2"
      />
    </svg>
  );
}
