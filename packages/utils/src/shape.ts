import {
  curve,
  ellipse,
  lineSegment,
  pointFrom,
  pointRotateRads,
  pointsEqual,
  polygon,
} from "@prof/math";

import type {
  Curve,
  Ellipse,
  GlobalPoint,
  LineSegment,
  LocalPoint,
  Polygon,
  Radians,
} from "@prof/math";

import type {
  ExcalidrawElement,
  ExcalidrawEllipseElement,
  ExcalidrawFreeDrawElement,
} from "@prof/element/types";

import type { Drawable, Op } from "roughjs/bin/core";

export type GeometricShape<Point extends GlobalPoint | LocalPoint = GlobalPoint> =
  | {
      type: "line";
      data: LineSegment<Point>;
    }
  | {
      type: "polygon";
      data: Polygon<Point>;
    }
  | {
      type: "curve";
      data: Curve<Point>;
    }
  | {
      type: "ellipse";
      data: Ellipse<Point>;
    }
  | {
      type: "polyline";
      data: LineSegment<Point>[];
    }
  | {
      type: "polycurve";
      data: Curve<Point>[];
    };

export const getCurvePathOps = (drawable: Drawable): Op[] => {
  const pathSet = drawable.sets.find((set) => set.type === "path");
  return pathSet ? pathSet.ops : drawable.sets[0]?.ops ?? [];
};

export const getPolygonShape = <Point extends GlobalPoint | LocalPoint>(
  element: ExcalidrawElement,
): GeometricShape<Point> => {
  const { angle, width, height, x, y } = element;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const center = pointFrom<Point>(cx, cy);

  if (element.type === "diamond") {
    const top = pointRotateRads(
      pointFrom<Point>(cx, y),
      center,
      angle as Radians,
    );
    const right = pointRotateRads(
      pointFrom<Point>(x + width, cy),
      center,
      angle as Radians,
    );
    const bottom = pointRotateRads(
      pointFrom<Point>(cx, y + height),
      center,
      angle as Radians,
    );
    const left = pointRotateRads(
      pointFrom<Point>(x, cy),
      center,
      angle as Radians,
    );

    return {
      type: "polygon",
      data: polygon(top, right, bottom, left),
    };
  }

  const nw = pointRotateRads(pointFrom<Point>(x, y), center, angle as Radians);
  const ne = pointRotateRads(
    pointFrom<Point>(x + width, y),
    center,
    angle as Radians,
  );
  const se = pointRotateRads(
    pointFrom<Point>(x + width, y + height),
    center,
    angle as Radians,
  );
  const sw = pointRotateRads(
    pointFrom<Point>(x, y + height),
    center,
    angle as Radians,
  );

  return {
    type: "polygon",
    data: polygon(nw, ne, se, sw),
  };
};

export const getEllipseShape = <Point extends GlobalPoint | LocalPoint>(
  element: ExcalidrawEllipseElement,
): GeometricShape<Point> => {
  const center = pointFrom<Point>(
    element.x + element.width / 2,
    element.y + element.height / 2,
  );
  return {
    type: "ellipse",
    data: ellipse(center, element.width / 2, element.height / 2),
  };
};

const opsToCurves = <Point extends GlobalPoint | LocalPoint>(
  ops: Op[],
  offset: Point,
  angle: Radians,
  center: Point,
): Curve<Point>[] => {
  const curves: Curve<Point>[] = [];
  let current = pointFrom<Point>(offset[0], offset[1]);

  const toGlobal = (dataX: number, dataY: number): Point =>
    pointRotateRads(
      pointFrom<Point>(offset[0] + dataX, offset[1] + dataY),
      center,
      angle,
    );

  for (const op of ops) {
    if (op.op === "move" && op.data.length >= 2) {
      current = toGlobal(op.data[0], op.data[1]);
    } else if (op.op === "bcurveTo" && op.data.length >= 6) {
      const cp1 = toGlobal(op.data[0], op.data[1]);
      const cp2 = toGlobal(op.data[2], op.data[3]);
      const end = toGlobal(op.data[4], op.data[5]);
      curves.push(curve(current, cp1, cp2, end));
      current = end;
    } else if (op.op === "lineTo" && op.data.length >= 2) {
      const next = toGlobal(op.data[0], op.data[1]);
      curves.push(curve(current, current, next, next));
      current = next;
    }
  }

  return curves;
};

const opsToSegments = <Point extends GlobalPoint | LocalPoint>(
  ops: Op[],
  offset: Point,
  angle: Radians,
  center: Point,
): LineSegment<Point>[] => {
  const segments: LineSegment<Point>[] = [];
  let current = pointRotateRads(offset, center, angle);

  const toGlobal = (dataX: number, dataY: number): Point =>
    pointRotateRads(
      pointFrom<Point>(offset[0] + dataX, offset[1] + dataY),
      center,
      angle,
    );

  for (const op of ops) {
    if (op.op === "move" && op.data.length >= 2) {
      current = toGlobal(op.data[0], op.data[1]);
    } else if (op.op === "lineTo" && op.data.length >= 2) {
      const next = toGlobal(op.data[0], op.data[1]);
      segments.push(lineSegment(current, next));
      current = next;
    } else if (op.op === "bcurveTo" && op.data.length >= 6) {
      const next = toGlobal(op.data[4], op.data[5]);
      segments.push(lineSegment(current, next));
      current = next;
    }
  }

  return segments;
};

export const getCurveShape = <Point extends GlobalPoint | LocalPoint>(
  roughShape: Drawable,
  startingPoint: Point,
  angle: Radians,
  center: GlobalPoint,
): GeometricShape<Point> => {
  const ops = getCurvePathOps(roughShape);
  const centerPoint = pointFrom<Point>(center[0], center[1]);
  const hasBezier = ops.some((op) => op.op === "bcurveTo");

  if (hasBezier) {
    return {
      type: "polycurve",
      data: opsToCurves(ops, startingPoint, angle, centerPoint),
    };
  }

  return {
    type: "polyline",
    data: opsToSegments(ops, startingPoint, angle, centerPoint),
  };
};

export const getClosedCurveShape = <Point extends GlobalPoint | LocalPoint>(
  element: ExcalidrawElement,
  roughShape: Drawable,
  startingPoint: Point,
  angle: Radians,
  center: GlobalPoint,
): GeometricShape<Point> => {
  const ops = getCurvePathOps(roughShape);
  const centerPoint = pointFrom<Point>(center[0], center[1]);
  const hasBezier = ops.some((op) => op.op === "bcurveTo");

  if (hasBezier) {
    const curves = opsToCurves(ops, startingPoint, angle, centerPoint);
    if (curves.length > 0) {
      const first = curves[0][0];
      const last = curves[curves.length - 1][3];
      if (!pointsEqual(first, last)) {
        curves.push(curve(last, last, first, first));
      }
    }
    return {
      type: "polycurve",
      data: curves,
    };
  }

  const polyPoints: Point[] = [];
  if ("points" in element && Array.isArray(element.points)) {
    for (const pt of element.points) {
      polyPoints.push(
        pointRotateRads(
          pointFrom<Point>(element.x + pt[0], element.y + pt[1]),
          centerPoint,
          angle,
        ),
      );
    }
  }

  if (polyPoints.length > 0) {
    return {
      type: "polygon",
      data: polygon(...polyPoints),
    };
  }

  return {
    type: "polyline",
    data: opsToSegments(ops, startingPoint, angle, centerPoint),
  };
};

export const getFreedrawShape = <Point extends GlobalPoint | LocalPoint>(
  element: ExcalidrawFreeDrawElement,
  center: GlobalPoint,
  isClosed: boolean,
): GeometricShape<Point> => {
  const centerPoint = pointFrom<Point>(center[0], center[1]);
  const globalPoints = element.points.map((pt) =>
    pointRotateRads(
      pointFrom<Point>(element.x + pt[0], element.y + pt[1]),
      centerPoint,
      element.angle,
    ),
  );

  if (isClosed && globalPoints.length >= 3) {
    return {
      type: "polygon",
      data: polygon(...globalPoints),
    };
  }

  const segments: LineSegment<Point>[] = [];
  for (let i = 0; i < globalPoints.length - 1; i++) {
    segments.push(lineSegment(globalPoints[i], globalPoints[i + 1]));
  }

  if (segments.length === 0 && globalPoints.length === 1) {
    segments.push(lineSegment(globalPoints[0], globalPoints[0]));
  }

  return {
    type: "polyline",
    data: segments,
  };
};
