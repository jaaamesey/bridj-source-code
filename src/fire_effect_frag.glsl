precision highp float;

uniform float iTime;
uniform vec2 iResolution;
uniform float offset_y;

float random(vec2 pos)
{
    return fract(sin(dot(pos, vec2(12.9898, 78.233))) * 43758.5453);
}

float value_noise(vec2 pos)
{
    vec2 p = floor(pos);
    vec2 f = fract(pos);

    float v00 = random(p + vec2(0.0, 0.0));
    float v10 = random(p + vec2(1.0, 0.0));
    float v01 = random(p + vec2(0.0, 1.0));
    float v11 = random(p + vec2(1.0, 1.0));

    vec2 u = f * f * (3.0 - 2.0 * f);

    return mix(mix(v00, v10, u.x), mix(v01, v11, u.x), u.y);
}

float procedural_noise_tex(vec2 shifted_uv)
{
    return (
    value_noise(shifted_uv * 0.984864) * 20.0
        + value_noise(shifted_uv * 2.543) * 10.0
        + value_noise(shifted_uv * 9.543543) * 8.0
        + value_noise(shifted_uv * 21.65436) * 5.0
        + value_noise(shifted_uv * 42.0) * 2.0
        + value_noise(shifted_uv * 87.135148) * 2.0
        + value_noise(shifted_uv * 340.66534654)
    ) / 48.0;
}

void main() {
    vec4 root_color = vec4(1.0, 0.75, 0.3, 1.0);
    vec4 tip_color = vec4(1.0, 0.03, 0.001, 1.0);
    vec2 fire_speed = vec2(0.9, -4.5);
    float fire_aperture = 0.5;
    float fire_alpha = 0.7;
    float intensity = 1.0;

    vec2 UV = 6.0 * ((gl_FragCoord.xy / iResolution) + offset_y);

    float fire_shortness = intensity * 230.0 + 100.0 * random(UV * iTime);

    vec2 shifted_uv = UV + (iTime * fire_speed) - 0.1 * cos(UV);
    float fire_noise = procedural_noise_tex(shifted_uv);
    float noise = 1.0 - 0.001 * UV.y * (((UV.y + fire_aperture) * fire_noise - fire_aperture) * fire_shortness);
    vec4 fire_color = mix(tip_color, root_color, noise);

    gl_FragColor = fire_color;
    gl_FragColor.a = clamp(noise, 0.0, 1.0) * fire_alpha;
}
