'use client';

import React, { useEffect, useRef } from 'react';
import { Transformer } from 'react-konva';
import type Konva from 'konva';

interface SelectionTransformerProps {
  selectedIds: string[];
  stageRef: React.RefObject<Konva.Stage | null>;
  onTransformEnd?: (e: Konva.KonvaEventObject<Event>) => void;
}

export const SelectionTransformer: React.FC<SelectionTransformerProps> = ({
  selectedIds,
  stageRef,
  onTransformEnd,
}) => {
  const trRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    if (!trRef.current || !stageRef.current) return;
    const stage = stageRef.current;

    if (selectedIds.length === 0) {
      trRef.current.nodes([]);
      trRef.current.getLayer()?.batchDraw();
      return;
    }

    const selectedNodes: Konva.Node[] = [];
    selectedIds.forEach(id => {
      const node = stage.findOne(`#${id}`);
      if (node) {
        selectedNodes.push(node);
      }
    });

    trRef.current.nodes(selectedNodes);
    trRef.current.getLayer()?.batchDraw();
  }, [selectedIds, stageRef]);

  if (selectedIds.length === 0) return null;

  return (
    <Transformer
      ref={trRef}
      boundBoxFunc={(oldBox, newBox) => {
        // limit minimum size
        if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
          return oldBox;
        }
        return newBox;
      }}
      anchorFill="#3b82f6"
      anchorStroke="#ffffff"
      anchorCornerRadius={2}
      anchorSize={8}
      borderStroke="#3b82f6"
      borderStrokeWidth={1.5}
      borderDash={[4, 4]}
      rotateAnchorOffset={24}
      keepRatio={false}
      {...(onTransformEnd ? { onTransformEnd } : {})}
    />
  );
};
