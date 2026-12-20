import { useRouterState } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import { animateDecoration } from "@/lib/motion";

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
	// Keep the server-rendered artwork off the page until the dashboard
	// has installed its first animation frame.
	const dashboard = useRouterState({
		select: (state) => /^\/protokolle\/?$/.test(state.location.pathname),
	});
	const [pending, setPending] = useState(dashboard);
	useLayoutEffect(() => setPending(false), []);
	const button = useRef<HTMLButtonElement>(null);
	useLayoutEffect(() => {
		const target = button.current;
		const art = target?.querySelector("svg");
		const light = art?.querySelector("radialGradient[data-light]");
		if (!dashboard || !target || !art || !light) return;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)");
		let frame = 0;
		let pointer: DOMPoint | undefined;
		const clear = () => {
			cancelAnimationFrame(frame);
			frame = 0;
			pointer = undefined;
			delete target.dataset.lit;
		};
		const paint = () => {
			frame = 0;
			const matrix = art.getScreenCTM();
			if (!matrix || !pointer || reduced.matches) return clear();
			const { x, y } = pointer.matrixTransform(matrix.inverse());
			if (!Number.isFinite(x + y)) return clear();
			light.setAttribute("cx", String(x));
			light.setAttribute("cy", String(y));
			target.dataset.lit = "";
			// The opening and spin can move the art under a stationary pointer.
			if (
				art.getAnimations().length ||
				target.parentElement?.getAnimations().length
			)
				frame = requestAnimationFrame(paint);
		};
		const track = (event: PointerEvent) => {
			if (event.pointerType === "touch" || reduced.matches) return clear();
			pointer = new DOMPoint(event.clientX, event.clientY);
			if (!frame) frame = requestAnimationFrame(paint);
		};
		const spin = () => {
			if (pointer && !frame) frame = requestAnimationFrame(paint);
		};
		target.addEventListener("pointerenter", track);
		target.addEventListener("pointermove", track);
		target.addEventListener("pointerleave", clear);
		target.addEventListener("pointercancel", clear);
		target.addEventListener("click", spin);
		reduced.addEventListener("change", clear);
		return () => {
			clear();
			target.removeEventListener("pointerenter", track);
			target.removeEventListener("pointermove", track);
			target.removeEventListener("pointerleave", clear);
			target.removeEventListener("pointercancel", clear);
			target.removeEventListener("click", spin);
			reduced.removeEventListener("change", clear);
		};
	}, [dashboard]);
	return (
		<div
			data-pending={pending || undefined}
			className="motion-safe:data-pending:invisible pointer-events-none relative mb-4 min-[1200px]:fixed min-[1200px]:inset-0 min-[1200px]:z-0 min-[1200px]:mb-0 min-[1200px]:overflow-hidden"
		>
			<svg
				aria-hidden="true"
				data-ribbon
				viewBox="0 0 1200 900"
				fill="none"
				focusable="false"
				className="hidden min-[1200px]:block fixed top-16 h-[56rem] w-[75rem] max-w-none overflow-visible"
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
				</defs>

				<g
					mask="url(#main-watermark-ribbon-mask)"
					className="stroke-brand/[0.1] dark:stroke-brand/[0.14]"
					strokeWidth="0.8"
				>
					{RIBBON_OFFSETS.map((offset) => (
						<path
							key={`top-${offset}`}
							d={RIBBON_PATH}
							transform={`translate(0 ${180 + offset}) scale(3 1)`}
						/>
					))}
					{[-8, 0, 8].map((offset) => (
						<path
							key={`bottom-${offset}`}
							d={RIBBON_PATH}
							transform={`translate(45 ${180 + offset}) scale(3 -1) translate(0 -96)`}
						/>
					))}
				</g>
			</svg>
			{/* Move a tightly bounded layer so the masked strokes are painted once. */}
			<div
				data-rosette
				className="relative mx-auto aspect-square w-24 min-[1200px]:absolute min-[1200px]:w-[40rem]"
			>
				<button
					type="button"
					aria-label="Guilloché drehen"
					className="group/foil pointer-events-auto block size-full cursor-pointer rounded-full focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brass min-[1200px]:[clip-path:circle(48%)] focus-visible:-outline-offset-4"
					ref={button}
					onClick={({ currentTarget }) => {
						if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
							return;
						const art = currentTarget.querySelector("svg");
						if (!art || art.getAnimations().length) return;
						animateDecoration(
							art,
							{
								transform: ["rotate(0deg)", "rotate(360deg)"],
								scale: [1, 1.04, 1],
							},
							{ duration: 1550, easing: "cubic-bezier(.36,0,.2,1)" },
						);
					}}
				>
					<svg
						aria-hidden="true"
						viewBox="720 330 640 640"
						fill="none"
						focusable="false"
						className="size-full max-[1200px]:[&_g]:stroke-2 max-[1200px]:[&_g:first-of-type]:stroke-brand/45 max-[1200px]:[&_g:last-of-type]:stroke-brass/60"
					>
						<defs>
							<radialGradient
								id="foil"
								data-light
								gradientUnits="userSpaceOnUse"
								cx="1040"
								cy="650"
								r="152"
							>
								<stop stopColor="#f4cd76" />
								<stop offset=".32" stopColor="#ce963e" stopOpacity=".84" />
								<stop offset=".58" stopColor="#d29578" stopOpacity=".42" />
								<stop offset="1" stopColor="#9baa83" stopOpacity="0" />
							</radialGradient>
							{/* A single light field avoids rotating the gradient with each ellipse. */}
							<mask id="foil-mask">
								<use href="#foil-lines" stroke="white" strokeWidth="1.35" />
							</mask>
							<radialGradient id="main-watermark-rosette-fade">
								<stop offset="0" stopColor="white" />
								<stop offset="0.7" stopColor="white" stopOpacity="0.9" />
								<stop offset="1" stopColor="white" stopOpacity="0" />
							</radialGradient>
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
							mask="url(#main-watermark-rosette-mask)"
							className="stroke-brand/[0.13] dark:stroke-brand/[0.17]"
							strokeWidth="0.8"
						>
							<g id="foil-lines">
								{OUTER_ROSETTE_ANGLES.map((angle) => (
									<ellipse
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
										key={`inner-${angle}`}
										cx="1040"
										cy="650"
										rx="109"
										ry="35"
										transform={`rotate(${angle} 1040 650)`}
									/>
								))}
							</g>
						</g>
						{dashboard && (
							<rect
								x="720"
								y="330"
								width="640"
								height="640"
								mask="url(#foil-mask)"
								fill="url(#foil)"
								className="opacity-0 motion-safe:transition-opacity motion-safe:group-data-lit/foil:opacity-50"
							/>
						)}
						<g
							mask="url(#main-watermark-rosette-mask)"
							className="stroke-brass/[0.16] dark:stroke-brass/[0.21]"
							strokeWidth="0.9"
						>
							{[308, 294, 214, 203, 123].map((radius) => (
								<circle key={radius} cx="1040" cy="650" r={radius} />
							))}
						</g>
					</svg>
				</button>
			</div>
		</div>
	);
}
