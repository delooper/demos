precision highp float;

uniform vec3 uDiffuseLight;
uniform vec3 uLightPosition;
uniform vec3 uAmbientLight;

// The lamp near the viewer, used for the gray knot. Its shadow map holds the distance to the nearest
// surface, seen from the lamp.
uniform bool uLamp;
uniform vec3 uLampDirection;
uniform vec3 uEye;
uniform mat4 uShadowView;
uniform sampler2D uShadowMap;
uniform float uShadowTexel;
uniform float uShadowBias;
uniform float uShadowOffset;
uniform float uShadowFront;       // the smallest depth that the knot can have
uniform float uShadowDeep;        // the depth of the map divided by its width
uniform float uLampSize;          // the radius of the lamp divided by its distance
uniform vec3 uLampLight;         // ambient, diffuse and specular

varying vec4 vColor;
varying vec3 vNormal;
varying vec3 vPosition;

float unpackDepth(vec4 c) {
    return dot(c, vec4(1.0, 1.0/255.0, 1.0/65025.0, 1.0/16581375.0));
}

// Sample i of n, spread evenly over a unit disc.
vec2 onDisc(float i, float n, float turn) {
    float angle = 2.39996*i + turn;
    return sqrt((i + 0.5)/n)*vec2(cos(angle), sin(angle));
}

// The fraction of the lamp that this point sees. The shadow of an edge is blurred in proportion to the
// size of the lamp and to the distance from the edge.
float lit(vec3 normal) {
    vec3 p = (uShadowView * vec4(vPosition + uShadowOffset*normal, 1.0)).xyz*0.5 + 0.5;
    if(p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) {
        return 1.0;
    }
    // Turning the samples by a different angle in each pixel hides their pattern.
    float turn = 6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
    // The surface itself comes nearer to the lamp on one side, if it is tilted.
    float c = max(dot(normal, uLampDirection), 0.2);
    float slope = sqrt(1.0 - c*c)/c/uShadowDeep;

    // First the average depth of what is in the way, then how much of the lamp it hides.
    float least = 1.5*uShadowTexel;
    float radius = max(least, uShadowDeep*uLampSize*(p.z - uShadowFront));
    float sum = 0.0, found = 0.0;
    for(int i = 0; i < 40; i++) {
        vec2 q = radius*onDisc(float(i), 40.0, turn);
        float depth = unpackDepth(texture2D(uShadowMap, p.xy + q));
        if(depth < p.z - uShadowBias - slope*length(q)) {
            sum += depth;
            found += 1.0;
        }
    }
    if(found == 0.0) {
        return 1.0;
    }
    radius = max(least, uShadowDeep*uLampSize*(p.z - sum/found));
    float hidden = 0.0;
    for(int i = 0; i < 64; i++) {
        vec2 q = radius*onDisc(float(i), 64.0, turn);
        if(unpackDepth(texture2D(uShadowMap, p.xy + q)) < p.z - uShadowBias - slope*length(q)) {
            hidden += 1.0;
        }
    }
    return 1.0 - hidden/64.0;
}

void main() {
    // Normalize the normal because it is interpolated and not 1.0 in length any more
    vec3 normal = normalize(vNormal);

    if(uLamp) {
        vec3 halfway = normalize(uLampDirection + normalize(uEye - vPosition));
        float facing = max(dot(uLampDirection, normal), 0.0);
        float light = facing > 0.0 ? lit(normal) : 0.0;
        float shine = uLampLight.z*pow(max(dot(halfway, normal), 0.0), 40.0);
        gl_FragColor = vec4(vColor.rgb*(uLampLight.x + uLampLight.y*facing*light) + shine*light, vColor.a);
        return;
    }

    // Calculate the light direction and make its length 1.
    vec3 lightDirection = uLightPosition;

    // The dot product of the light direction and the orientation of a surface (the normal)
    float nDotL = max(dot(lightDirection, normal), 0.0);

    // Calculate the final color from diffuse reflection and ambient reflection
    vec3 diffuse = uDiffuseLight * vColor.rgb * nDotL;
    vec3 ambient = uAmbientLight * vColor.rgb;
    gl_FragColor = vec4(diffuse + ambient, vColor.a);
}
