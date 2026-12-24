"use client";

import { useEffect, useState } from "react";

const heroImages = [
	"https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=2200&q=90",
	"https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=2200&q=90",
	"https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=2200&q=90",
	"https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=2200&q=90",
	"https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=2200&q=90",
];

export function HeroCarouselBackground() {
	const [activeImage, setActiveImage] = useState(0);

	useEffect(() => {
		const interval = window.setInterval(() => {
			setActiveImage((current) => (current + 1) % heroImages.length);
		}, 6500);

		return () => window.clearInterval(interval);
	}, []);

	return (
		<div className="absolute inset-0 -z-20 overflow-hidden bg-[#11100f]" aria-hidden="true">
			{heroImages.map((image, index) => (
				<div
					key={image}
					className={`absolute inset-0 bg-cover bg-center transition-[opacity,transform] duration-[1400ms] ease-in-out motion-reduce:duration-0 ${
						activeImage === index
							? "scale-100 opacity-100"
							: "scale-[1.035] opacity-0"
					}`}
					style={{ backgroundImage: `url("${image}")` }}
				/>
			))}
		</div>
	);
}
