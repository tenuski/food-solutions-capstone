"use client";
import { Component, lazy, Suspense, type ReactNode } from "react";
import { Beaker } from "lucide-react";

const Scene = lazy(() => import("./product-scene").then(module => ({ default: module.ProductScene })));
function StaticScene() {
  return <div className="static-scene"><Beaker size={120} strokeWidth={1} aria-hidden="true" /><p>Desarrollo de sabores</p><span>Evaluación de matriz, proceso y perfil sensorial.</span></div>;
}
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <StaticScene /> : this.props.children; }
}
export function SceneView({ enabled }: { enabled: boolean }) {
  return enabled ? <SceneBoundary><Suspense fallback={<StaticScene />}><Scene /></Suspense></SceneBoundary> : <StaticScene />;
}
