import React from "react";

interface AirNestLogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
}

export const AirNestLogo: React.FC<AirNestLogoProps> = ({
  size = 28,
  animated = false,
  className = "",
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient
          id="airnestFrostGrad"
          x1="4"
          y1="4"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#67BAF4" />
          <stop offset="100%" stopColor="#1E466B" />
        </linearGradient>
        <linearGradient
          id="airnestMistGrad"
          x1="8"
          y1="10"
          x2="32"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#67BAF4" />
          <stop offset="100%" stopColor="#1E466B" />
        </linearGradient>
      </defs>

      {/* Outer circulating wind arc */}
      <g
        className={
          animated ? "origin-center motion-safe:animate-[spin_2.6s_linear_infinite]" : ""
        }
      >
        <path
          d="M 20 4.5 A 15.5 15.5 0 0 1 34.8 15.5"
          stroke="url(#airnestFrostGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M 33.8 27 A 15.5 15.5 0 0 1 8.5 30.4"
          stroke="url(#airnestFrostGrad)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeOpacity="0.82"
        />
        <path
          d="M 5.4 24.5 A 15.5 15.5 0 0 1 13.5 5.9"
          stroke="url(#airnestMistGrad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />
      </g>

      {/* Inner protective nest cradle */}
      <path
        d="M 10.5 21.5 C 12.2 27.2 16 29.5 20 29.5 C 24 29.5 27.8 27.2 29.5 21.5"
        stroke="url(#airnestFrostGrad)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Serene clean-air core drop */}
      <path
        d="M 20 11.5 C 20 11.5 24.5 16.3 24.5 19.6 C 24.5 22.1 22.5 24 20 24 C 17.5 24 15.5 22.1 15.5 19.6 C 15.5 16.3 20 11.5 20 11.5 Z"
        fill="url(#airnestFrostGrad)"
        className={animated ? "motion-safe:animate-pulse" : ""}
      />
    </svg>
  );
};
