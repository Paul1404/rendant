import { useLayoutEffect, useRef } from "react";

const timeScale = 1.4;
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
						duration: duration * timeScale,
						delay: delay * timeScale,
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

		const rosette = document.querySelector<HTMLElement>("[data-rosette]");
		if (
			rosette?.getClientRects().length &&
			window.matchMedia("(min-width: 1200px)").matches
		) {
			const arrival = 2250;
			const duration = arrival + 2700;
			play(
				rosette,
				{ translate: ["calc(-100vw - 75%) -80px", "0px 0px"] },
				0,
				arrival,
				"cubic-bezier(.3,.08,.2,1)",
			);
			// Match angular speed at arrival, then coast for one turn.
			play(
				rosette,
				{
					transform: ["rotate(-300deg)", "rotate(0deg)", "rotate(360deg)"],
					offset: [0, arrival / duration, 1],
					easing: [
						"cubic-bezier(.3,0,.6,.52)",
						"cubic-bezier(.25,.3,.85,1)",
						"linear",
					],
				},
				0,
				duration,
			);
			play(
				document.querySelector("[data-ribbon]"),
				{ opacity: [0, 1] },
				180,
				1450,
				"ease-in-out",
			);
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
		// Reveal the curve and its points together with one composited slide.
		play(
			root.querySelector("[data-chart-cover]"),
			{ translate: ["0%", "100%"] },
			traceStart,
			traceDuration,
		);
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
