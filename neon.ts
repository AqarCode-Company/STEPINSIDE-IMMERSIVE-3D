import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  // Services this branch needs. `neon deploy` reconciles them against the branch.
  buckets: {
    // Private bucket for 3D assets (GLB/glTF/USDZ), textures and thumbnails.
    // Objects are only reachable through a presigned URL minted by the API.
    uploads: {},
  },
  auth: true,
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      return {};
    }
    if (!branch.exists) {
      return { ttl: "7d" };
    }
    return {};
  },
});
