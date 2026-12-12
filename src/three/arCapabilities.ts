export interface DeviceCapabilities {
  webgl2Supported: boolean;
  isSoftwareGl: boolean;
  gpuRenderer: string;
  webXrArSupported: boolean;
  isIos: boolean;
  isAndroid: boolean;
  quickLookSupported: boolean;
  sceneViewerSupported: boolean;
}

export function detectWebGLContext(): { supported: boolean; isSoftwareGl: boolean; gpuRenderer: string } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: true, gpuRenderer: 'Unavailable' };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || 'WebGL');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl, gpuRenderer: gpu };
  } catch {
    return { supported: false, isSoftwareGl: true, gpuRenderer: 'Blocked' };
  }
}

export async function detectDeviceCapabilities(): Promise<DeviceCapabilities> {
  const gl = detectWebGLContext();
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);

  let webXrArSupported = false;
  try {
    const navXr = (navigator as Navigator & { xr?: { isSessionSupported: (mode: string) => Promise<boolean> } }).xr;
    if (navXr && typeof navXr.isSessionSupported === 'function') {
      webXrArSupported = await navXr.isSessionSupported('immersive-ar');
    }
  } catch {
    webXrArSupported = false;
  }

  const anchor = document.createElement('a');
  const quickLookSupported = isIos && anchor.relList?.supports?.('ar') === true;
  const sceneViewerSupported = isAndroid;

  return {
    webgl2Supported: gl.supported,
    isSoftwareGl: gl.isSoftwareGl,
    gpuRenderer: gl.gpuRenderer,
    webXrArSupported,
    isIos,
    isAndroid,
    quickLookSupported,
    sceneViewerSupported,
  };
}
