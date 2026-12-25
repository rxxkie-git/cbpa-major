/**
 * Solid chart-curve brand icon matching the ReUI chart-curve silhouette.
 */
const ChartCurveIcon = ({ size = 20, color = "currentColor", ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    aria-hidden="true"
    {...props}
  >
    <path
      d="M 4 3.5 V 15.5 A 4.5 4.5 0 0 0 8.5 20 H 20.5"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M 6.5 15.5 V 12.2 C 6.5 11.4 7.1 11.1 7.8 11.3 C 8.6 11.5 9.5 11.3 10.4 10.4 L 13.4 7.4 C 14.8 6.0 16.5 5.4 17.8 5.5 C 18.8 5.6 19.5 6.4 19.5 7.6 V 15.5 A 2 2 0 0 1 17.5 17.5 H 8.5 A 2 2 0 0 1 6.5 15.5 Z"
      fill={color}
    />
  </svg>
);

export default ChartCurveIcon;
