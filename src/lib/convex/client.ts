import { ConvexReactClient } from 'convex/react';

const deploymentUrl = import.meta.env.VITE_CONVEX_URL?.trim();

export const convexDeploymentUrl = deploymentUrl && deploymentUrl.length > 0 ? deploymentUrl : null;
export const isConvexConfigured = convexDeploymentUrl !== null;
export const convexClient = convexDeploymentUrl
  ? new ConvexReactClient(convexDeploymentUrl)
  : null;
