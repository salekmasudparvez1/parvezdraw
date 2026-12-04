import {
  curve,
  ellipse,
  pointFrom,
  pointRotateRads,
  polygon,
  polygonFromPoints,
} from "@prof/math";

import type {
  Curve,
  Ellipse,
  GlobalPoint,
  LocalPoint,
  Polygon,
  Radians,
} from "@prof/math";
import type {
  ExcalidrawElement,
  ExcalidrawEllipseElement,
  ExcalidrawFreeDrawElement,
  ExcalidrawLinearElement,
} from "@prof/element/types";
import type { Drawable, Op } from "roughjs/bin/core";

export type GeometricShape<Point extends GlobalPoint | LocalPoint> =
  | {
      type: "polygon";
      data: Polygon<Point>;
    }
  | {
      type: "polyline";
      data: [Point, Point][];
    }
  | {
      type: "polycurve";
      data: Curve<Point>[];
    }
  | {
      type: "ellipse";
      data: Ellipse<Point>;
    };

export const getCurvePathOps = (shape: Drawable): Op[] => {
  for (const set of shape.sets) {
    if (set.type === "path") {
      return set.ops;
    }
  }
  return shape.sets[0]?.ops ?? [];
};

export const getPolygonShape = <Point extends GlobalPoint | LocalPoint>(
  element: ExcalidrawElement,
): GeometricShape<Point> => {
  const { x, y, width, height, angle } = element;
  const cx = x + width / 2;
  const cy = y + height / 2;
  const center = pointFrom<Point>(cx, cy);

  if (element.type === "diamond") {
    const points = [
      pointFrom<Point>(cx, y),
      pointFrom<Point>(x + width, cy),
      pointFrom<Point>(cx, y + height),
      pointFrom<Point>(x, cy),
    ].map((p) => pointRotateRads(p, center, angle));

    return {
      type: "polygon",
      data: polygonFromPoints(points) as Polygon<Point>,
    };
  }

  const nw = pointRotateRads(pointFrom<Point>(x, y), center, angle);
  const ne = pointRotateRads(pointFrom<Point>(x + width, y), center, angle);
  const se = pointRotateRads(
    pointFrom<Point>(x + width, y + height),
    center,
    angle,
  );
  const sw = pointRotateRads(pointFrom<Point>(x, y + height), center, angle);

  return {
    type: "polygon",
    data: polygon(nw, ne, se, sw) as Polygon<Point>,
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

export const getFreedrawShape = <Point extends GlobalPoint | LocalPoint>(
  element: ExcalidrawFreeDrawElement,
  center: Point,
  isClosed = false,
): GeometricShape<Point> => {
  const pts = element.points.map((p) =>
    pointRotateRads(
      pointFrom<Point>(element.x + p[0], element.y + p[1]),
      center,
      element.angle as Radians,
    ),
  );

  if (isClosed && pts.length > 2) {
    return {
      type: "polygon",
      data: polygonFromPoints(pts) as Polygon<Point>,
    };
  }

  const segments: [Point, Point][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    segments.push([pts[i], pts[i + 1]]);
  }
  return {
    type: "polyline",
    data: segments,
  };
};

const opsToCurves = <Point extends GlobalPoint | LocalPoint>(
  shape: Drawable,
  origin: Point,
  angle: Radians,
  center: Point,
): Curve<Point>[] => {
  const ops = getCurvePathOps(shape);
  const curves: Curve<Point>[] = [];
  let current = pointFrom<Point>(origin[0], origin[1]);

  const toGlobal = (lx: number, ly: number) =>
    pointRotateRads(
      pointFrom<Point>(origin[0] + lx, origin[1] + ly),
      center,
      angle,
    );

  for (const op of ops) {
    if (op.op === "move") {
      current = toGlobal(op.data[0], op.data[1]);
    } else if (op.op === "lineTo") {
      const end = toGlobal(op.data[0], op.data[1]);
      curves.push(curve(current, current, end, end));
      current = end;
    } else if (op.op === "bcurveTo") {
      const cp1 = toGlobal(op.data[0], op.data[1]);
      const cp2 = toGlobal(op.data[2], op.data[3]);
      const end = toGlobal(op.data[4], op.data[5]);
      curves.push(curve(current, cp1, cp2, end));
      current = end;
    }
  }

  return curves;
};

export const getCurveShape = <Point extends GlobalPoint | LocalPoint>(
  roughShape: Drawable,
  origin: Point,
  angle: Radians,
  center: Point,
): GeometricShape<Point> => {
  return {
    type: "polycurve",
    data: opsToCurves(roughShape, origin, angle, center),
  };
};

export const getClosedCurveShape = <Point extends GlobalPoint | LocalPoint>(
  element: ExcalidrawLinearElement,
  roughShape: Drawable,
  origin: Point,
  angle: Radians,
  center: Point,
): GeometricShape<Point> => {
  const curves = opsToCurves(roughShape, origin, angle, center);
  if (curves.length > 0) {
    return {
      type: "polycurve",
      data: curves,
    };
  }
  const pts = element.points.map((p) =>
    pointRotateRads(
      pointFrom<Point>(origin[0] + p[0], origin[1] + p[1]),
      center,
      angle,
    ),
  );
  return {
    type: "polygon",
    data: polygonFromPoints(pts) as Polygon<Point>,
  };
};
