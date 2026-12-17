"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const COLORS = [
    "#f24106",
    "#f582aa",
    "#f1ab24",
    "#a39901",
    "#947dc9",
    "#8fb3ee",
];
const PARTICLES = 160;
const DURATION_MS = 4500;

type Particle = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    angle: number;
    spin: number;
    color: string;
};

// Plain canvas instead of a library: ~4.5 s of animation, then the loop stops for good.
export function Confetti({ delayMs = 0 }: { delayMs?: number }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context || prefersReducedMotion()) return;

        let frame = 0;
        const timeout = setTimeout(() => {
            const ratio = window.devicePixelRatio || 1;
            const width = window.innerWidth;
            const height = window.innerHeight;
            canvas.width = width * ratio;
            canvas.height = height * ratio;
            context.scale(ratio, ratio);

            const particles: Particle[] = Array.from(
                { length: PARTICLES },
                () => ({
                    x: width / 2 + (Math.random() - 0.5) * width * 0.3,
                    y: height * 0.35,
                    vx: (Math.random() - 0.5) * 16,
                    vy: -Math.random() * 16 - 4,
                    size: 6 + Math.random() * 8,
                    angle: Math.random() * Math.PI,
                    spin: (Math.random() - 0.5) * 0.3,
                    color: COLORS[Math.floor(Math.random() * COLORS.length)],
                }),
            );

            const startedAt = performance.now();
            const draw = (now: number) => {
                const elapsed = now - startedAt;
                context.clearRect(0, 0, width, height);
                context.globalAlpha = Math.max(0, 1 - elapsed / DURATION_MS);
                for (const particle of particles) {
                    particle.vy += 0.35;
                    particle.vx *= 0.99;
                    particle.x += particle.vx;
                    particle.y += particle.vy;
                    particle.angle += particle.spin;
                    context.save();
                    context.translate(particle.x, particle.y);
                    context.rotate(particle.angle);
                    context.fillStyle = particle.color;
                    context.fillRect(
                        -particle.size / 2,
                        -particle.size / 4,
                        particle.size,
                        particle.size / 2,
                    );
                    context.restore();
                }
                if (elapsed < DURATION_MS) frame = requestAnimationFrame(draw);
                else context.clearRect(0, 0, width, height);
            };
            frame = requestAnimationFrame(draw);
        }, delayMs);

        return () => {
            clearTimeout(timeout);
            cancelAnimationFrame(frame);
        };
    }, [delayMs]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden
            className="pointer-events-none fixed inset-0 z-50 size-full"
        />
    );
}
