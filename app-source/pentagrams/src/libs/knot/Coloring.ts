// Colours for the points of a knot, as functions of the position along it (0 to 1).

import { vec3 } from "gl-matrix";

export type KnotColor = (param : number) => vec3;
export type KnotColoring = "height" | "gray" | "count";

export const Gray : vec3 = [0.62, 0.63, 0.65];
export const Unsure : vec3 = [1, 0.3, 0.7];

// Both run from low to high. They keep clear of the orange and purple of the circles as far as possible.
// The gradient of the energy legend in styles.css uses the same colours.
const EnergyRamp : vec3[] = [[0.1, 0.2, 0.55], [0.35, 0.4, 0.75], [0.85, 0.3, 0.45], [1, 0.72, 0.1]];
const CountRamp : vec3[] = [[0.45, 0.82, 0.78], [0.1, 0.58, 0.68], [0.05, 0.3, 0.5], [0.02, 0.08, 0.2]];

function ramp(colors : vec3[], t : number) : vec3{
    const s = Math.max(0, Math.min(1, t))*(colors.length - 1), i = Math.min(colors.length - 2, Math.floor(s));
    return vec3.lerp(vec3.create(), colors[i], colors[i + 1], s - i);
}

// Energy density on a logarithmic scale that stays the same while the knot relaxes, so that the
// knot is seen to cool down.
export class EnergyScale{

    private _low : number;
    private _high : number;

    constructor(density : Float64Array){
        this._high = Math.max(...density);
        this._low = Math.max(Math.min(...density)/2, this._high/20);
    }

    // `first` is the position of the first corner along the knot.
    public color(density : Float64Array, first : number = 0) : KnotColor{
        const n = density.length, span = Math.log(this._high/this._low);
        return (param) => {
            const s = (((param - first) % 1) + 1) % 1*n, i = Math.floor(s) % n;
            const value = density[i] + (s - Math.floor(s))*(density[(i + 1) % n] - density[i]);
            return ramp(EnergyRamp, Math.log(Math.max(value, this._low)/this._low)/span);
        };
    }
}

export type CountColors = {
    color : KnotColor;
    legend : { count : number; color : vec3 }[];
    unsure : number;                // the fraction of the knot where circles were missed
};

// Colours each point by the number of circles that have it as their red point. Where the signed count
// is not `mu`, some circle was missed, so the number is not known.
export function countColors(frames : Frames, mu : number | null) : CountColors{
    const counts = frames.map(({circles}) =>
        mu === null || circles.reduce((sum, c) => sum + (c.sign || 0), 0) === mu ? circles.length : -1);
    const values = Array.from(new Set(counts.filter((c) => c >= 0))).sort((a, b) => a - b);
    const colors = new Map<number, vec3>(values.map((v, i) : [number, vec3] =>
        [v, ramp(CountRamp, values.length > 1 ? i/(values.length - 1) : 0.4)]));
    return {
        color : (param) => colors.get(counts[Math.round(param*counts.length) % counts.length]) || Unsure,
        legend : values.map((count) => ({count, color : <vec3>colors.get(count)})),
        unsure : counts.filter((c) => c < 0).length/counts.length,
    };
}
