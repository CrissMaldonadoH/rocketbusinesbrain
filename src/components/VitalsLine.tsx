export default function VitalsLine({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Grid */}
      <g opacity=".08" stroke="currentColor">
        <line x1="0" y1="30" x2="600" y2="30" />
        <line x1="0" y1="70" x2="600" y2="70" />
        <line x1="0" y1="110" x2="600" y2="110" />
        <line x1="0" y1="150" x2="600" y2="150" />

        <line x1="100" y1="0" x2="100" y2="180" />
        <line x1="200" y1="0" x2="200" y2="180" />
        <line x1="300" y1="0" x2="300" y2="180" />
        <line x1="400" y1="0" x2="400" y2="180" />
        <line x1="500" y1="0" x2="500" y2="180" />
      </g>

      {/* Area */}
      <path
        d="
        M20 145
        C80 140 110 110 160 120
        S250 90 300 95
        S390 50 440 65
        S520 35 580 45
        L580 180
        L20 180
        Z
        "
        fill="url(#area)"
        opacity=".2"
      />

      {/* Line */}
      <path
        d="
        M20 145
        C80 140 110 110 160 120
        S250 90 300 95
        S390 50 440 65
        S520 35 580 45
        "
        stroke="url(#line)"
        strokeWidth="4"
        strokeLinecap="round"
        className="motion-safe:animate-[dash_3s_linear_infinite]"
        strokeDasharray="1200"
      />

      {/* Active point */}
      <circle cx="580" cy="45" r="6" fill="#5CC2AE">
        <animate
          attributeName="r"
          values="6;9;6"
          dur="2s"
          repeatCount="indefinite"
        />
      </circle>

      <defs>
        <linearGradient id="line" x1="20" y1="0" x2="580" y2="0">
          <stop offset="0%" stopColor="#4FA8BE" />
          <stop offset="50%" stopColor="#5CC2AE" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>

        <linearGradient
          id="area"
          x1="0"
          y1="0"
          x2="0"
          y2="180"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#5CC2AE" />
          <stop offset="100%" stopColor="#5CC2AE" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}
