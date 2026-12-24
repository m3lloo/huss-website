// Pictures of the app's world and films for the website. Run by world_shots.py,
// from inside the app's folder.
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter_test/flutter_test.dart';
import 'package:huss/domain/models/avatar_config.dart';
import 'package:huss/features/together/room/room3d.dart';
import 'package:huss/features/together/world/films.dart';
import 'package:huss/features/together/world/level.dart';
import 'package:huss/features/together/world/places.dart';
import 'package:huss/features/together/world/world_painter.dart';
import 'package:huss/core/graphics/solid.dart';
import 'package:material_ui/material_ui.dart';

/// The site's sample characters (SAMPLE in avatar.ts).
const you = AvatarConfig(skin: 2, hairColor: 1, face: 1, top: 1);
const ines = AvatarConfig(
  skin: 1,
  hair: 20,
  hairColor: 4,
  shirt: 12,
  pants: 12,
  face: 5,
  top: 18,
  bottom: 13,
  shoes: 13,
  extras: 1 << 29 | 1 << 38,
  body: 1,
);

typedef Spot = ({
  String out,
  String place,
  String room,
  Offset shift,
  double yaw,
  double pitch,
  double dist,
  bool dark,
  String act,
  double up,
});

const spots = <Spot>[
  (
    out: 'home',
    place: 'home',
    room: 'kitchen',
    shift: Offset(-.6, 2.4),
    yaw: .3,
    pitch: .36,
    dist: 10.5,
    dark: true,
    act: 'five',
    up: 1.5,
  ),
  (
    out: 'town',
    place: 'town',
    room: 'park',
    shift: Offset(-.5, 3.4),
    yaw: .1,
    pitch: .2,
    dist: 13,
    dark: false,
    act: 'wave',
    up: 2.6,
  ),
  (
    out: 'cafe',
    place: 'cafe',
    room: 'cafe',
    shift: Offset(-1, 1.2),
    yaw: .25,
    pitch: .34,
    dist: 10,
    dark: false,
    act: 'wave',
    up: 1.5,
  ),
  (
    out: 'hiromitsu',
    place: 'hiromitsu',
    room: 'tatami',
    shift: Offset(0, 0),
    yaw: .2,
    pitch: .32,
    dist: 10.5,
    dark: true,
    act: 'stand',
    up: 1.6,
  ),
  (
    out: 'mall',
    place: 'mall',
    room: 'atrium',
    shift: Offset(0, 4),
    yaw: .2,
    pitch: .34,
    dist: 11.5,
    dark: true,
    act: 'cheer',
    up: 1.6,
  ),
  (
    out: 'beach',
    place: 'beach',
    room: 'shore',
    shift: Offset(-3, .5),
    yaw: .1,
    pitch: .16,
    dist: 10.5,
    dark: false,
    act: 'hold',
    up: 2.1,
  ),
  (
    out: 'fair',
    place: 'fair',
    room: 'stalls',
    shift: Offset(3.4, 1.2),
    yaw: -.1,
    pitch: .1,
    dist: 13.5,
    dark: true,
    act: 'cheer',
    up: 3.4,
  ),
];

/// The two of them side by side at [p], turned to the camera.
List<Actor> pair(String act, Offset p, double yaw) {
  final gap = act == 'hold' ? .92 : 1.05;
  V3 at(double x) => V3(p.dx + x, 0, p.dy);
  return switch (act) {
    'wave' => [
      Actor(
        config: you,
        pos: at(-gap),
        facing: yaw + .2,
        arms: .85,
        rightArm: 0,
        tilt: .03,
      ),
      Actor(
        config: ines,
        pos: at(gap),
        facing: yaw - .25,
        turn: -.2,
        roll: .08,
      ),
    ],
    'cheer' => [
      Actor(
        config: you,
        pos: at(-gap),
        facing: yaw + .2,
        arms: .95,
        jump: .35,
        mouth: .8,
      ),
      Actor(
        config: ines,
        pos: at(gap),
        facing: yaw - .2,
        arms: .9,
        jump: .12,
        mouth: .7,
      ),
    ],
    'five' => [
      Actor(
        config: you,
        pos: at(-gap),
        facing: yaw + .45,
        arms: .62,
        leftArm: 0,
      ),
      Actor(
        config: ines,
        pos: at(gap),
        facing: yaw - .45,
        arms: .62,
        rightArm: 0,
      ),
    ],
    'hold' => [
      Actor(config: you, pos: at(-gap), facing: yaw + .3, turn: .25, roll: .06),
      Actor(
        config: ines,
        pos: at(gap),
        facing: yaw - .3,
        turn: -.25,
        roll: -.06,
      ),
    ],
    _ => [
      Actor(config: you, pos: at(-gap), facing: yaw + .3, turn: .2),
      Actor(config: ines, pos: at(gap), facing: yaw - .3, turn: -.15),
    ],
  };
}

/// Film, shot, and how far into the shot.
const stills = [
  ('star', 9, .85),
  ('sea', 8, .45),
  ('bolt', 2, .85),
  ('moon', 51, .45),
];

Future<void> save(
  void Function(Canvas, Size) draw,
  Size size,
  double scale,
  String path,
) async {
  final rec = ui.PictureRecorder();
  final c = Canvas(rec)..scale(scale);
  draw(c, size);
  final img = await rec.endRecording().toImage(
    (size.width * scale).round(),
    (size.height * scale).round(),
  );
  final d = await img.toByteData(format: ui.ImageByteFormat.png);
  File(path).writeAsBytesSync(d!.buffer.asUint8List());
}

void main() {
  final out = Platform.environment['SHOT_DIR']!;
  const scale = 3.0; // Drawn large and scaled down, for smooth edges.
  testWidgets('site', (tester) async {
    await tester.runAsync(() async {
      for (final s in spots) {
        final level = placeById(s.place);
        final scene = WorldScene(level);
        final a = scene.areas.firstWhere((a) => a.room.id == s.room);
        final p = scene.walk.nearest(
          a.rect.center + s.shift,
          from: level.start,
        );
        {
          final cam = RoomCamera(
            yaw: s.yaw,
            pitch: s.pitch,
            dist: s.dist,
            target: V3(p.dx, s.up, p.dy),
          );
          for (final l in scene.lines) {
            l.aim(cam.eye, p, 1);
          }
          scene.clearView(cam.eye, p, 1);
          final painter = WorldPainter(
            scene: scene,
            camera: cam,
            focus: p,
            time: 12,
            actors: pair(s.act, p, s.yaw),
            bodies: level.motion?.call().at(12, .016, [p]) ?? const [],
            accent: const Color(0xFFC7FF63),
            dark: s.dark,
          );
          await save(
            painter.paint,
            const Size(800, 450),
            scale,
            '$out/${s.out}.png',
          );
        }
      }
      for (final (id, shot, k) in stills) {
        final f = filmById(id);
        final s = f.shots[shot];
        await save(
          FilmPainter(
            film: f,
            time: f.startOf(s) + s.seconds * k,
            a: you,
            b: ines,
          ).paint,
          const Size(640, 360),
          scale,
          '$out/film-$id.png',
        );
      }
    });
  });
}
