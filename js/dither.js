
const canvas = document.createElement('canvas');
canvas.id = 'bgCanvas';
canvas.style.position = 'fixed';
canvas.style.top = '0';
canvas.style.left = '0';
canvas.style.width = '100%';
canvas.style.height = '100%';
canvas.style.zIndex = '-1';
document.body.appendChild(canvas);

const gl = canvas.getContext('webgl');

if (!gl) {
    console.error('WebGL not supported');
}

// Shader sources
const vertexShaderSource = `
    attribute vec2 a_position;
    varying vec2 v_uv;
    void main() {
        v_uv = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
    }
`;

const fragmentShaderSource = `
    precision mediump float;
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec2 u_mouse;
    varying vec2 v_uv;

    // Simplex 2D noise
    vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }

    float snoise(vec2 v){
        const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                -0.577350269189626, 0.024390243902439);
        vec2 i  = floor(v + dot(v, C.yy) );
        vec2 x0 = v -   i + dot(i, C.xx);
        vec2 i1;
        i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
        vec4 x12 = x0.xyxy + C.xxzz;
        x12.xy -= i1;
        i = mod(i, 289.0);
        vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
        + i.x + vec3(0.0, i1.x, 1.0 ));
        vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
        m = m*m ;
        m = m*m ;
        vec3 x = 2.0 * fract(p * C.www) - 1.0;
        vec3 h = abs(x) - 0.5;
        vec3 ox = floor(x + 0.5);
        vec3 a0 = x - ox;
        m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
        vec3 g;
        g.x  = a0.x  * x0.x  + h.x  * x0.y;
        g.yz = a0.yz * x12.xz + h.yz * x12.yw;
        return 130.0 * dot(m, g);
    }

    // Bayer Matrix 4x4 (Hardcoded)
    float getBayer(vec2 coord) {
        // 4x4 Bayer Matrix values scaled to 0..1
        //  0  8  2 10
        // 12  4 14  6
        //  3 11  1  9
        // 15  7 13  5
        // Divided by 16.0
        
        int x = int(mod(coord.x, 4.0));
        int y = int(mod(coord.y, 4.0));
        int index = y * 4 + x;
        
        if(index == 0) return 0.0/16.0;
        if(index == 1) return 8.0/16.0;
        if(index == 2) return 2.0/16.0;
        if(index == 3) return 10.0/16.0;
        if(index == 4) return 12.0/16.0;
        if(index == 5) return 4.0/16.0;
        if(index == 6) return 14.0/16.0;
        if(index == 7) return 6.0/16.0;
        if(index == 8) return 3.0/16.0;
        if(index == 9) return 11.0/16.0;
        if(index == 10) return 1.0/16.0;
        if(index == 11) return 9.0/16.0;
        if(index == 12) return 15.0/16.0;
        if(index == 13) return 7.0/16.0;
        if(index == 14) return 13.0/16.0;
        return 5.0/16.0;
    }

    void main() {
        vec2 coord = gl_FragCoord.xy;
        vec2 uv = v_uv;
        
        // Aspect ratio correction for noise
        vec2 aspect = vec2(u_resolution.x / u_resolution.y, 1.0);
        vec2 noiseUV = uv * aspect;
        
        // Mouse influence
        vec2 mouseUV = u_mouse * aspect;
        float dist = distance(noiseUV, mouseUV);
        float mouseEffect = smoothstep(0.4, 0.0, dist) * 0.2;
        
        // Animated Noise
        float n = snoise(noiseUV * 3.0 + vec2(u_time * 0.1, u_time * 0.15));
        
        // Composition
        float val = n * 0.5 + 0.5; // range 0..1
        val += mouseEffect;
        
        // Vignette
        float vig = 1.0 - length((uv - 0.5) * vec2(1.0, u_resolution.y/u_resolution.x));
        val *= smoothstep(0.2, 0.8, vig);

        // Dither Threshold
        float threshold = getBayer(coord);
        
        // Color Palette (Monochromatic)
        vec3 colorBg = vec3(0.05, 0.05, 0.05); // Almost Black
        vec3 colorFg = vec3(0.4, 0.4, 0.4);    // Grey
        vec3 colorHigh = vec3(0.9, 0.9, 0.9);  // Off-White
        
        vec3 finalColor;
        
        // 3-tone dithering
        if (val > threshold + 0.5) {
            finalColor = colorHigh;
        } else if (val > threshold) {
            finalColor = colorFg;
        } else {
            finalColor = colorBg;
        }
        
        gl_FragColor = vec4(finalColor, 1.0);
    }
`;

function createShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Shader Compile Error:', gl.getShaderInfoLog(shader));
        gl.deleteShader(shader);
        return null;
    }
    return shader;
}

const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);

const program = gl.createProgram();
gl.attachShader(program, vertexShader);
gl.attachShader(program, fragmentShader);
gl.linkProgram(program);

if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program Link Error:', gl.getProgramInfoLog(program));
}

gl.useProgram(program);

const positionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,
    1, -1,
    -1, 1,
    -1, 1,
    1, -1,
    1, 1,
]), gl.STATIC_DRAW);

const positionLocation = gl.getAttribLocation(program, 'a_position');
gl.enableVertexAttribArray(positionLocation);
gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

const timeLocation = gl.getUniformLocation(program, 'u_time');
const resolutionLocation = gl.getUniformLocation(program, 'u_resolution');
const mouseLocation = gl.getUniformLocation(program, 'u_mouse');

let mouseX = 0;
let mouseY = 0;

window.addEventListener('mousemove', (e) => {
    // Normalize mouse to 0..1
    mouseX = e.clientX / window.innerWidth;
    mouseY = 1.0 - (e.clientY / window.innerHeight); // Flip Y for GL
});

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
}

window.addEventListener('resize', resize);
resize();

function render(time) {
    time *= 0.001;
    gl.uniform1f(timeLocation, time);
    gl.uniform2f(mouseLocation, mouseX, mouseY);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    requestAnimationFrame(render);
}

requestAnimationFrame(render);
