// src/hub/features/F6_OSINTBoard/components/NeoGalaxyCanvas.tsx
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SceneManager } from '../../../shared/three/SceneManager';
import { createBloomPass } from '../../../shared/three/BloomSetup';
import { WebGLDetector } from '../../../shared/three/WebGLDetector';
import { ForceEngine3D } from './ForceEngine3D';
import { GalaxyNode } from './GalaxyNode';
import { EnergyPulseEdge } from './EnergyPulseEdge';

interface NeoGalaxyCanvasProps {
  nodes: any[];
  edges: any[];
  onNodeClick?: (nodeId: string) => void;
}

interface HoveredNodeInfo {
  id: string;
  label: string;
  type: string;
  x: number;
  y: number;
}

const NODE_COLORS: Record<string, string> = {
  root: '#FFD700',
  inflow: '#38BDF8',
  outflow: '#FB7185',
};

const NeoGalaxyCanvas: React.FC<NeoGalaxyCanvasProps> = ({ nodes, edges, onNodeClick }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onNodeClickRef = useRef(onNodeClick);
  onNodeClickRef.current = onNodeClick;

  const [hovered, setHovered] = useState<HoveredNodeInfo | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !WebGLDetector.isWebGLAvailable()) return;

    const manager = new SceneManager(container, {
      background: '#020208',
      distance: 180,
    });
    const { composer } = createBloomPass(manager.renderer, manager.scene, manager.camera);

    const simNodes = nodes.map((n, idx) => ({
      ...n,
      x: n.type === 'root' ? 0 : Math.cos(idx) * 30,
      y: n.type === 'root' ? 0 : Math.sin(idx) * 30,
      z: n.type === 'root' ? 0 : ((idx % 5) - 2) * 15,
    }));
    const simEdges = edges.map((e) => ({ ...e }));

    const forceEngine = new ForceEngine3D(simNodes, simEdges);
    const meshMap = new Map<string, GalaxyNode>();
    const interactiveMeshes: THREE.Mesh[] = [];
    const edgeObjects: EnergyPulseEdge[] = [];

    simNodes.forEach((node) => {
      const color = node.color || NODE_COLORS[node.type] || '#94A3B8';
      const size = node.type === 'root' ? 3.5 : 1.8;
      const gNode = new GalaxyNode({
        ...node,
        color,
        size,
        intensity: node.type === 'root' ? 0.9 : 0.5,
      });
      gNode.mesh.userData = { id: node.id, label: node.label, nodeType: node.type };
      gNode.updatePosition(node.x || 0, node.y || 0, node.z || 0);
      manager.scene.add(gNode.mesh);
      meshMap.set(node.id, gNode);
      interactiveMeshes.push(gNode.mesh);
    });

    edges.forEach((edge) => {
      const srcId = typeof edge.source === 'string' ? edge.source : edge.source?.id;
      const tgtId = typeof edge.target === 'string' ? edge.target : edge.target?.id;
      const srcMesh = meshMap.get(srcId);
      const tgtMesh = meshMap.get(tgtId);
      if (!srcMesh || !tgtMesh) return;

      const edgeColor = edge.direction === 'out' ? '#FB7185' : '#38BDF8';
      const pulseEdge = new EnergyPulseEdge(
        srcId,
        tgtId,
        srcMesh.mesh.position,
        tgtMesh.mesh.position,
        edgeColor
      );
      manager.scene.add(pulseEdge.line);
      manager.scene.add(pulseEdge.particles);
      edgeObjects.push(pulseEdge);
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const pickHit = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, manager.camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length === 0) return null;
      return {
        data: hits[0].object.userData as { id: string; label: string; nodeType: string },
        relX: clientX - rect.left,
        relY: clientY - rect.top,
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (interactiveMeshes.length === 0) return;
      const hit = pickHit(e.clientX, e.clientY);
      if (hit) {
        container.style.cursor = 'pointer';
        setHovered({
          id: hit.data.id,
          label: hit.data.label,
          type: hit.data.nodeType || 'peer',
          x: hit.relX,
          y: hit.relY,
        });
      } else {
        container.style.cursor = 'move';
        setHovered(null);
      }
    };

    const handleClick = (e: MouseEvent) => {
      if (!onNodeClickRef.current || interactiveMeshes.length === 0) return;
      const hit = pickHit(e.clientX, e.clientY);
      if (hit?.data?.id) {
        onNodeClickRef.current(hit.data.id);
      }
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('click', handleClick);

    manager.animate((time) => {
      const timeSec = time * 0.001;
      simNodes.forEach((node) => {
        const mesh = meshMap.get(node.id);
        if (mesh) {
          mesh.updatePosition(node.x || 0, node.y || 0, node.z || 0);
        }
      });

      edgeObjects.forEach((edgeObj) => {
        const src = meshMap.get(edgeObj.sourceId);
        const tgt = meshMap.get(edgeObj.targetId);
        if (src && tgt) {
          edgeObj.update(src.mesh.position, tgt.mesh.position, timeSec);
        }
      });

      composer.render();
    });

    return () => {
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('click', handleClick);
      setHovered(null);
      forceEngine.stop();
      edgeObjects.forEach((e) => e.dispose());
      meshMap.forEach((m) => {
        m.mesh.geometry.dispose();
        (m.mesh.material as THREE.Material).dispose();
      });
      manager.stop();
    };
  }, [nodes, edges]);

  return (
    <div ref={containerRef} className="w-full h-full relative cursor-move">
      {hovered && (
        <div
          style={{ left: hovered.x + 12, top: hovered.y + 12 }}
          className="absolute z-30 pointer-events-none rounded-xl bg-black/95 border border-gold/40 px-3 py-2 shadow-xl text-[10px] font-mono max-w-[240px]"
        >
          <div className="text-gold font-black uppercase tracking-wider mb-0.5">
            {hovered.type} NODE
          </div>
          <div className="text-white break-all">{hovered.id}</div>
          <div className="text-gray-400 text-[9px] mt-1">Click to pivot trace</div>
        </div>
      )}

      {nodes.length > 0 && (
        <div className="absolute bottom-4 left-4 z-20 flex items-center gap-3 bg-black/80 border border-white/10 px-3.5 py-2 rounded-full backdrop-blur-xl text-[9px] font-mono uppercase">
          <span className="flex items-center gap-1.5 text-gold">
            <span className="size-2 rounded-full bg-gold" /> Target
          </span>
          <span className="flex items-center gap-1.5 text-sky-400">
            <span className="size-2 rounded-full bg-sky-400" /> Inflow
          </span>
          <span className="flex items-center gap-1.5 text-rose-400">
            <span className="size-2 rounded-full bg-rose-400" /> Outflow
          </span>
        </div>
      )}

      {nodes.length === 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6 z-10">
          <p className="text-xs font-black uppercase tracking-[0.3em] text-gold/60 mb-2">
            3D UTXO Flow Topology Ready
          </p>
          <p className="text-[11px] text-gray-500 max-w-sm">
            Enter a Bitcoin address above or run the sample trace to map live Blockstream inflows and outflows.
          </p>
        </div>
      )}
    </div>
  );
};

export default NeoGalaxyCanvas;
