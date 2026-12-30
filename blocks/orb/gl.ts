// The few WebGL steps every pass needs.

export interface Program {
  handle: WebGLProgram;
  uniforms: Map<string, WebGLUniformLocation>;
}

/** Null when the graphics card refuses the shader, so the caller can fall back. */
export function buildProgram(gl: WebGLRenderingContext, vertex: string, fragment: string): Program | null {
  const handle = gl.createProgram();
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const shader = gl.createShader(type);
    if (!shader || !handle) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(handle, shader);
    return shader;
  });
  if (!handle || shaders.includes(null)) return null;
  // The same slot for the points in every program.
  gl.bindAttribLocation(handle, 0, "point");
  gl.linkProgram(handle);
  shaders.forEach((s) => gl.deleteShader(s));
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    gl.deleteProgram(handle);
    return null;
  }
  const uniforms = new Map<string, WebGLUniformLocation>();
  const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < count; i++) {
    const name = gl.getActiveUniform(handle, i)?.name;
    const at = name && gl.getUniformLocation(handle, name);
    if (name && at) uniforms.set(name.replace("[0]", ""), at);
  }
  return { handle, uniforms };
}

export function upload(gl: WebGLRenderingContext, data: Float32Array): WebGLBuffer | null {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  return buffer;
}

export function readPoints(gl: WebGLRenderingContext, slot: number, buffer: WebGLBuffer | null) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot, 3, gl.FLOAT, false, 0, 0);
}
