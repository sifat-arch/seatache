/**
 * Generates seat labels for a room: A, B, ..., Z, AA, AB, ...
 * `index` is zero-based.
 */
export const seatLabelForIndex = (index: number) => {
	let current = index + 1;
	let label = "";

	while (current > 0) {
		current -= 1;
		label = String.fromCharCode(65 + (current % 26)) + label;
		current = Math.floor(current / 26);
	}

	return label;
};

export const generateSeatLabels = (capacity: number) => {
	return Array.from({ length: capacity }, (_, index) =>
		seatLabelForIndex(index),
	);
};
