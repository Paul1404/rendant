import { useLayoutEffect, useRef } from "react";

const traceStart = 610;
const traceDuration = 1450;
const accent = "color-mix(in srgb, var(--primary) 12%, transparent)";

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
		play(
			mark,
			{ filter: ["none", "drop-shadow(0 0 4px var(--nav-accent))", "none"] },
			160,
			1050,
		);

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
			const glint =
				"linear-gradient(110deg, transparent 38%, #d3ac5718 46%, #fff9db45 50%, #d3ac571a 52%, transparent 62%)";
			play(
				card,
				{
					backgroundImage: [glint, glint],
					backgroundSize: ["300% 100%", "300% 100%"],
					backgroundPosition: ["100% 0", "0% 0"],
				},
				delay + 120,
				1050,
				"ease-in-out",
			);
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
			// Reveal by x coordinate so the pen and dots stay aligned at every aspect ratio.
			play(
				plot.querySelector("svg"),
				{ clipPath: ["inset(-10% 100% -10% -2%)", "inset(-10% 0% -10% -2%)"] },
				traceStart,
				traceDuration,
			);
			play(
				plot.querySelector("[data-pen]"),
				{ translate: ["0%", "100%"], opacity: [0, 0.45, 0.45, 0.45, 0] },
				traceStart,
				traceDuration,
			);
			for (const dot of plot.querySelectorAll<HTMLElement>("[data-point]")) {
				const delay = traceStart + Number(dot.dataset.point) * traceDuration;
				play(
					dot,
					{
						opacity: [0, 1, 1],
						scale: [0, 1.15, 1],
						boxShadow: [
							`0 0 0 0 ${accent}`,
							`0 0 0 5px ${accent}`,
							"0 0 0 9px transparent",
						],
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
