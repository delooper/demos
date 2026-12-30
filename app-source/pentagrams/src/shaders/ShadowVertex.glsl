precision highp float;
attribute vec4 aPosition;

uniform mat4 mWorld;
uniform mat4 uShadowView;

void main() {
    gl_Position = uShadowView * mWorld * aPosition;
    // Whatever is nearer to the lamp than the map reaches still casts a shadow.
    gl_Position.z = max(gl_Position.z, -gl_Position.w);
}
