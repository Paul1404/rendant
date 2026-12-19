import { useLayoutEffect, useRef } from "react";

const traceStart = 610;
const traceDuration = 1450;

// Own the timeline on the route, above the keyed period and chart controls.
export function useDashboardOpening() {
	const ref = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const root = ref.current;
		const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
		if (!root || reduced.matches || !root.animate) return;
		const animations: Animation[] = [];
		function play(
			target: Element | null,
			frames: PropertyIndexedKeyframes,
			delay: number,
			duration: number,
			easing = "linear",
		) {
			if (target)
				animations.push(
					target.animate(frames, {
						duration,
						delay,
						easing,
						fill: "backwards",
					}),
				);
		}
		const settle = "cubic-bezier(.22,.61,.32,1)";
		const mark = document.querySelector("header [data-register-mark]");
		mark?.querySelectorAll("path").forEach((stroke, i) => {
			const length = stroke.getTotalLength();
			play(
				stroke,
				{
					strokeDasharray: [length, length],
					strokeDashoffset: [length, 0],
				},
				i * 185,
				450,
				"ease-in-out",
			);
		});

		// Move the permanent artwork in its own coordinate system. The last
		// frame is the SVG's native position at every viewport width.
		const rosette = document.querySelector<SVGGElement>("[data-rosette]");
		if (rosette?.getClientRects().length) {
			play(
				rosette,
				{
					transform: [
						"translate(calc(-100vw - 500px), -80px) rotate(-105deg)",
						"translate(0px, 0px) rotate(0deg)",
					],
				},
				0,
				2250,
				"cubic-bezier(.3,.08,.2,1)",
			);
			for (const layer of rosette.querySelectorAll("g")) {
				play(
					layer,
					{ strokeWidth: ["1.8px", getComputedStyle(layer).strokeWidth] },
					450,
					1800,
					"ease-in-out",
				);
			}
			document.querySelectorAll("[data-ribbon] path").forEach((strand, i) => {
				play(
					strand,
					{ strokeDasharray: ["1 1", "1 1"], strokeDashoffset: [1, 0] },
					80 + i * 38,
					1350,
					"ease-in-out",
				);
			});
		}

		const sheet = {
			opacity: [0.4, 1],
			transform: [
				"perspective(950px) translateY(18px) rotateX(-5deg) rotateY(2deg) scale(.975)",
				"none",
			],
		};
		root.querySelectorAll("[data-kpi]").forEach((card, i) => {
			const delay = 220 + i * 125;
			play(card, sheet, delay, 1050, settle);
		});
		play(
			root.querySelector("[data-trend]"),
			{
				opacity: [0.5, 1],
				transform: [
					"perspective(1200px) translateY(12px) rotateX(-3deg) scale(.99)",
					"none",
				],
			},
			440,
			1050,
			settle,
		);
		play(
			root.querySelector("[data-ledger]"),
			{ opacity: [0.5, 1], translate: ["0 10px", "0 0"] },
			600,
			900,
			settle,
		);

		const plot = root.querySelector("[data-plot]");
		if (plot) {
			// Reveal by x coordinate so the curve and dots stay aligned at every aspect ratio.
			play(
				plot.querySelector("svg"),
				{ clipPath: ["inset(-10% 100% -10% -2%)", "inset(-10% 0% -10% -2%)"] },
				traceStart,
				traceDuration,
			);
			for (const dot of plot.querySelectorAll<HTMLElement>("[data-point]")) {
				const delay = traceStart + Number(dot.dataset.point) * traceDuration;
				play(
					dot,
					{
						opacity: [0, 1],
						scale: [0.6, 1],
					},
					delay,
					440,
					"ease-out",
				);
			}
		}
		const controller = new AbortController();
		const { signal } = controller;
		const stop = () => {
			controller.abort();
			for (const animation of animations) animation.cancel();
			animations.length = 0;
		};
		reduced.addEventListener("change", stop, { signal });
		document.addEventListener("pointerdown", stop, { signal });
		document.addEventListener("keydown", stop, { signal });
		root.addEventListener("focusin", stop, { signal });
		void Promise.allSettled(
			animations.map((animation) => animation.finished),
		).then(stop);
		return stop;
	}, []);
	return ref;
}
