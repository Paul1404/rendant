const OUTER_ROSETTE_ANGLES = Array.from(
	{ length: 12 },
	(_, index) => index * 15,
);
const MIDDLE_ROSETTE_ANGLES = Array.from(
	{ length: 8 },
	(_, index) => index * 22.5,
);
const INNER_ROSETTE_ANGLES = Array.from(
	{ length: 6 },
	(_, index) => index * 30,
);
const RIBBON_OFFSETS = [-16, -10, -5, 0, 5, 10, 16];

const RIBBON_PATH =
	"M0 48Q15 20 30 48Q45 20 60 48Q75 20 90 48Q105 20 120 48Q135 20 150 48Q165 20 180 48Q195 20 210 48Q225 20 240 48Q255 20 270 48Q285 20 300 48Q315 20 330 48Q345 20 360 48Q375 20 390 48Q405 20 420 48Q435 20 450 48Q465 20 480 48";

export function MainWatermark() {
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
		>
			<svg
				viewBox="0 0 1200 900"
				fill="none"
				focusable="false"
				className="hidden min-[900px]:block fixed top-16 h-[56rem] w-[75rem] max-w-none overflow-visible"
				style={{
					// Keep the large rosette in the unused right gutter. On ultra-wide
					// screens the cap lets it fade beyond the viewport instead of exposing
					// an empty strip at the edge.
					left: "calc(100vw - min(16rem, max(0px, calc(25vw - 18rem))) - 65rem)",
				}}
			>
				<title>Guilloché-Muster</title>
				<defs>
					<linearGradient
						id="main-watermark-ribbon-fade"
						gradientUnits="userSpaceOnUse"
						x1="0"
						y1="0"
						x2="1200"
						y2="0"
					>
						<stop offset="0" stopColor="white" stopOpacity="0" />
						<stop offset="0.42" stopColor="white" stopOpacity="0.18" />
						<stop offset="0.72" stopColor="white" stopOpacity="0.82" />
						<stop offset="1" stopColor="white" />
					</linearGradient>
					<radialGradient id="main-watermark-rosette-fade">
						<stop offset="0" stopColor="white" />
						<stop offset="0.7" stopColor="white" stopOpacity="0.9" />
						<stop offset="1" stopColor="white" stopOpacity="0" />
					</radialGradient>
					<mask
						id="main-watermark-ribbon-mask"
						maskUnits="userSpaceOnUse"
						x="-120"
						y="-120"
						width="1640"
						height="1140"
					>
						<rect
							x="0"
							y="0"
							width="1500"
							height="900"
							fill="url(#main-watermark-ribbon-fade)"
						/>
					</mask>
					<mask id="main-watermark-rosette-mask">
						<circle
							cx="1040"
							cy="650"
							r="330"
							fill="url(#main-watermark-rosette-fade)"
						/>
					</mask>
				</defs>

				<g
					data-ribbon
					mask="url(#main-watermark-ribbon-mask)"
					className="stroke-brand/[0.1] dark:stroke-brand/[0.14]"
					strokeWidth="0.8"
				>
					{RIBBON_OFFSETS.map((offset) => (
						<path
							key={`top-${offset}`}
							pathLength="1"
							d={RIBBON_PATH}
							transform={`translate(0 ${180 + offset}) scale(3 1)`}
						/>
					))}
					{[-8, 0, 8].map((offset) => (
						<path
							key={`bottom-${offset}`}
							pathLength="1"
							d={RIBBON_PATH}
							transform={`translate(45 ${180 + offset}) scale(3 -1) translate(0 -96)`}
						/>
					))}
				</g>

				<g
					data-watermark-seal
					mask="url(#main-watermark-rosette-mask)"
					className="stroke-brand/[0.13] dark:stroke-brand/[0.17]"
					strokeWidth="0.8"
				>
					<use href="#seal-lines" />
				</g>
				<g
					data-watermark-seal
					mask="url(#main-watermark-rosette-mask)"
					className="stroke-brass/[0.16] dark:stroke-brass/[0.21]"
					strokeWidth="0.9"
				>
					<use href="#seal-rings" />
				</g>
			</svg>
			<svg
				data-foil
				viewBox="720 330 640 640"
				fill="none"
				focusable="false"
				className="absolute opacity-0 size-[640px] max-w-none top-[394px] right-[calc(min(16rem,max(0px,25vw_-_18rem))_-_10rem)] max-[1380px]:size-[172px] max-[1380px]:top-[95px] max-[1380px]:right-[-34px] max-[600px]:size-[132px] max-[600px]:top-[97px] max-[365px]:right-[-46px] max-[600px]:right-[-20px]"
			>
				<title>Goldprägung</title>
				<defs>
					<g id="seal-lines">
						{OUTER_ROSETTE_ANGLES.map((angle) => (
							<ellipse
								pathLength="1"
								key={`outer-${angle}`}
								cx="1040"
								cy="650"
								rx="266"
								ry="102"
								transform={`rotate(${angle} 1040 650)`}
							/>
						))}
						{MIDDLE_ROSETTE_ANGLES.map((angle) => (
							<ellipse
								pathLength="1"
								key={`middle-${angle}`}
								cx="1040"
								cy="650"
								rx="182"
								ry="60"
								transform={`rotate(${angle} 1040 650)`}
							/>
						))}
						{INNER_ROSETTE_ANGLES.map((angle) => (
							<ellipse
								pathLength="1"
								key={`inner-${angle}`}
								cx="1040"
								cy="650"
								rx="109"
								ry="35"
								transform={`rotate(${angle} 1040 650)`}
							/>
						))}
					</g>
					<g id="seal-rings">
						{[308, 294, 214, 203, 123].map((radius) => (
							<circle
								pathLength="1"
								key={radius}
								cx="1040"
								cy="650"
								r={radius}
							/>
						))}
					</g>
					<g id="seal-die">
						<use href="#seal-lines" />
						<use href="#seal-rings" strokeWidth="2.8" />
					</g>
					<linearGradient id="seal-gold" x1="0" y1="0" x2="1" y2=".45">
						<stop stopColor="#754014" />
						<stop offset=".25" stopColor="#ebbf62" />
						<stop offset=".46" stopColor="#96601e" />
						<stop offset=".69" stopColor="#ffdc84" />
						<stop offset="1" stopColor="#925218" />
					</linearGradient>
				</defs>
				<use
					data-relief
					href="#seal-die"
					stroke="#57320e"
					opacity=".48"
					strokeWidth="1.6"
				/>
				<use data-bevel href="#seal-die" stroke="#fffdf2" strokeWidth="2.5" />
				<use
					href="#seal-die"
					stroke="url(#seal-gold)"
					strokeWidth="1.8"
					className="max-[1380px]:[stroke-width:3.4]"
				/>
				<g
					data-rake
					style={{
						maskImage:
							"linear-gradient(116deg, transparent 35%, #0005 44%, black 48%, black 50%, #0004 52%, transparent 56%)",
						maskSize: "300% 100%",
					}}
				>
					<use href="#seal-die" stroke="#ffc23c" strokeWidth="7" />
					<use href="#seal-die" stroke="#fffef2" strokeWidth="4" />
				</g>
			</svg>
		</div>
	);
}
