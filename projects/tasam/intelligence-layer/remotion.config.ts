/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// Three.js needs WebGL in headless Chrome. "angle" uses the GPU when present; in a CPU-only container
// pass --gl=swangle on the command line (see README).
Config.setChromiumOpenGlRenderer("angle");
Config.setConcurrency(2);
