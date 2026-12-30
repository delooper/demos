precision highp float;

// Spreads the depth over the four bytes of a pixel.
void main() {
    vec4 c = fract(gl_FragCoord.z*vec4(1.0, 255.0, 65025.0, 16581375.0));
    gl_FragColor = c - c.yzww*vec4(1.0/255.0, 1.0/255.0, 1.0/255.0, 0.0);
}
