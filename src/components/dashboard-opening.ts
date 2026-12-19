import { useLayoutEffect, useRef } from "react";

const traceStart = 260;
const traceDuration = 820;
const accent = "color-mix(in srgb, var(--primary) 20%, transparent)";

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
		const settle = "cubic-bezier(.16,.8,.25,1)";
		const mark = document.querySelector("header [data-register-mark]");
		mark?.querySelectorAll("path").forEach((stroke, i) => {
			play(
				stroke,
				{
					strokeDasharray: ["100 100", "100 100"],
					strokeDashoffset: [100, 0],
				},
				i * 95,
				235,
				"ease-in",
			);
		});
		play(
			mark,
			{ filter: ["none", "drop-shadow(0 0 6px var(--nav-accent))", "none"] },
			90,
			620,
		);

		const sheet = {
			opacity: [0.25, 1],
			transform: [
				"perspective(950px) translateY(32px) rotateX(-10deg) rotateY(5deg) scale(.94)",
				"none",
			],
		};
		root.querySelectorAll("[data-kpi]").forEach((card, i) => {
			const delay = 95 + i * 75;
			play(card, sheet, delay, 650, settle);
			const glint =
				"linear-gradient(110deg, transparent 38%, #d3ac5724 46%, #fff9db80 50%, #d3ac571a 52%, transparent 62%)";
			play(
				card,
				{
					backgroundImage: [glint, glint],
					backgroundSize: ["300% 100%", "300% 100%"],
					backgroundPosition: ["100% 0", "0% 0"],
				},
				delay + 70,
				600,
				"ease-in-out",
			);
		});
		play(
			root.querySelector("[data-trend]"),
			{
				opacity: [0.5, 1],
				transform: [
					"perspective(1200px) translateY(20px) rotateX(-5deg) scale(.98)",
					"none",
				],
			},
			180,
			640,
			settle,
		);
		play(
			root.querySelector("[data-ledger]"),
			{ opacity: [0.5, 1], translate: ["0 14px", "0 0"] },
			260,
			530,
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
				{ translate: ["0%", "100%"], opacity: [0, 0.75, 0.75, 0.75, 0] },
				traceStart,
				traceDuration,
			);
			for (const dot of plot.querySelectorAll<HTMLElement>("[data-point]")) {
				const delay = traceStart + Number(dot.dataset.point) * traceDuration;
				play(
					dot,
					{
						opacity: [0, 1, 1],
						scale: [0, 1.45, 1],
						boxShadow: [
							`0 0 0 0 ${accent}`,
							`0 0 0 5px ${accent}`,
							"0 0 0 9px transparent",
						],
					},
					delay,
					340,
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
