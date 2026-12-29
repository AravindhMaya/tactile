import { buildProgram, readPoints, upload } from "./gl";
import { BLUR, FLAT, GLOW } from "./shaders";
import { SCREEN } from "./shapes";

interface Target {
  texture: WebGLTexture | null;
  buffer: WebGLFramebuffer | null;
  size: number;
}

/**
 * Light that spills past the shape. The finished frame is copied, shrunk and blurred at two sizes,
 * then laid back on top. The blurs run on small fixed images, so the cost does not grow with the orb.
 */
export function createBloom(gl: WebGLRenderingContext) {
  const blur = buildProgram(gl, FLAT, BLUR);
  const glow = buildProgram(gl, FLAT, GLOW);
  if (!blur || !glow) return null;
  const screen = upload(gl, SCREEN);

  const target = (size: number): Target => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, key, value);
    if (!size) return { texture, buffer: null, size };
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { texture, buffer, size };
  };
  const frame = target(0);
  const half = target(384);
  const [near, near2, wide, wide2] = [target(192), target(192), target(48), target(48)] as const;
  let copied = 0;

  const pass = (from: Target, to: Target, x: number, y: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.buffer);
    gl.viewport(0, 0, to.size, to.size);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    gl.uniform2f(blur.uniforms.get("reach") ?? null, x / to.size, y / to.size);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    draw(pixels: number, amount: number, dark: boolean) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, frame.texture);
      if (copied === pixels) gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, pixels, pixels);
      else gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, (copied = pixels), pixels, 0);

      gl.disable(gl.BLEND);
      gl.useProgram(blur.handle);
      readPoints(gl, 0, screen);
      pass(frame, half, 0.4, 0.4);
      pass(half, near, 1, 0);
      pass(near, near2, 0, 1);
      pass(near2, near, 1, 0);
      pass(near, near2, 0, 1);
      pass(near2, wide, 1, 0);
      pass(wide, wide2, 0, 1);
      pass(wide2, wide, 1, 0);
      pass(wide, wide2, 0, 1);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, pixels, pixels);
      gl.enable(gl.BLEND);
      gl.useProgram(glow.handle);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, wide2.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, near2.texture);
      gl.uniform1i(glow.uniforms.get("image") ?? null, 0);
      gl.uniform1i(glow.uniforms.get("wide") ?? null, 1);
      gl.uniform1f(glow.uniforms.get("amount") ?? null, amount);
      gl.uniform1f(glow.uniforms.get("dark") ?? null, +dark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      for (const t of [frame, half, near, near2, wide, wide2]) {
        gl.deleteTexture(t.texture);
        gl.deleteFramebuffer(t.buffer);
      }
      gl.deleteBuffer(screen);
      gl.deleteProgram(blur.handle);
      gl.deleteProgram(glow.handle);
    },
  };
}
