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

		const foil = document.querySelector("[data-foil]");
		if (foil) {
			// Share the engraved paths with the resting watermark, but only
			// reveal the stationary impression once the moving seal has landed.
			for (const seal of document.querySelectorAll("[data-watermark-seal]")) {
				play(seal, { opacity: [0, 1] }, 1510, 600);
			}
			const draw = {
				strokeDasharray: ["1 1", "1 1"],
				strokeDashoffset: [1, 0],
			};
			foil.querySelectorAll("ellipse, circle").forEach((line, i) => {
				play(line, draw, 90 + i * 14, 980, "ease-in-out");
			});
			document.querySelectorAll("[data-ribbon] path").forEach((strand, i) => {
				play(strand, draw, 80 + i * 38, 1350, "ease-in-out");
			});
			play(
				foil,
				{
					opacity: [0, 0.9, 1, 1, 0],
					transform: [
						"translate(80%, -24%) rotate(-85deg) scale(.5)",
						"translate(14%, -29%) rotate(-42deg) scale(.76)",
						"translate(-3%, -4%) rotate(4deg) scale(1.03)",
						"translate(0%, 0%) rotate(0deg) scale(1)",
						"translate(0%, 0%) rotate(0deg) scale(1)",
					],
					offset: [0, 0.32, 0.58, 0.74, 1],
					easing: [
						"ease-in",
						"ease-out",
						"ease-in-out",
						"ease-in-out",
						"linear",
					],
				},
				0,
				2400,
			);
			for (const [part, lift] of [
				["relief", "3px 5px"],
				["bevel", "-1px -2px"],
			] as const) {
				play(
					foil.querySelector(`[data-${part}]`),
					{
						translate: ["0 0", lift, lift, "0 0"],
						offset: [0, 0.32, 0.78, 1],
					},
					80,
					1656,
					"ease-in-out",
				);
			}
			play(
				foil.querySelector("[data-rake]"),
				{
					maskPosition: ["0% 0", "100% 0"],
				},
				890,
				1170,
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
			play(
				card,
				{
					boxShadow: [
						"0 1px 3px #0001, inset 0 0 0 transparent",
						"0 3px 10px #8a531620, inset -2px 2px 0 #e7b958bb",
						"0 1px 3px #0001, inset 1px 1px 0 transparent",
					],
				},
				1510 + (3 - i) * 125,
				610,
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
