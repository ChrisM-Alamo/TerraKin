// models.js — Procedural Stylized 3D Models (Chibi Creatures, Explorer, Champions, & World Props)

(function (global) {
  'use strict';

  const { hexToRgb } = global.Math3D;
  const { createMeshBuilder } = global;
  const { SPECIES_MAP } = global.CreatureDB;

  const DARK_EYE = [0.11, 0.11, 0.15];
  const WHITE = [0.99, 0.99, 1.0];
  const BLUSH = [1.0, 0.56, 0.64];

  function addCuteEyes(mb, xOff, y, z, r = 0.085, blush = true) {
    for (const s of [-1, 1]) {
      mb.addSphere(s * xOff, y, z, r, r * 1.15, r * 0.7, DARK_EYE, 8, 6);
      mb.addSphere(s * (xOff - r * 0.25), y + r * 0.32, z + r * 0.55, r * 0.34, r * 0.34, r * 0.25, WHITE, 6, 5);
      if (blush) {
        mb.addSphere(s * (xOff + r * 0.9), y - r * 0.65, z - r * 0.15, r * 0.72, r * 0.42, r * 0.4, BLUSH, 7, 5);
      }
    }
  }

  function buildCreatureMeshData(speciesId, shiny = false) {
    const sp = SPECIES_MAP[speciesId];
    const pal = shiny ? sp.shinyPalette : sp.palette;
    const cMain = hexToRgb(pal.main);
    const cAcc = hexToRgb(pal.accent);
    const cEar = hexToRgb(pal.ear);
    const cBelly = hexToRgb(pal.belly);
    const mb = createMeshBuilder();

    switch (speciesId) {
      case 'fennspark': {
        // Plump fox torso + belly
        mb.addSphere(0, 0.48, -0.05, 0.42, 0.34, 0.54, cMain, 12, 9);
        mb.addSphere(0, 0.42, 0.12, 0.3, 0.26, 0.34, cBelly, 10, 7);
        // Fluffy neck ruff
        mb.addSphere(0, 0.68, 0.28, 0.34, 0.22, 0.28, cAcc, 10, 7);
        // Big chibi head
        mb.addSphere(0, 0.96, 0.36, 0.42, 0.36, 0.4, cMain, 12, 9);
        mb.addSphere(0, 0.88, 0.7, 0.16, 0.12, 0.18, cBelly, 9, 6);
        mb.addSphere(0, 0.92, 0.85, 0.06, 0.05, 0.05, DARK_EYE, 7, 5);
        addCuteEyes(mb, 0.19, 1.0, 0.7, 0.075, true);
        // Giant iconic Fennec ears!
        for (const s of [-1, 1]) {
          mb.addCone(s * 0.42, 1.38, 0.32, 0.24, 0.03, 0.72, cMain, 8, 0.05, 0, -s * 0.42);
          mb.addCone(s * 0.44, 1.4, 0.38, 0.14, 0.02, 0.56, cEar, 8, 0.05, 0, -s * 0.42);
        }
        // Legs
        for (const sx of [-0.22, 0.22]) {
          for (const sz of [-0.32, 0.24]) {
            mb.addCone(sx, 0.18, sz, 0.09, 0.11, 0.36, cMain, 8);
            mb.addSphere(sx, 0.06, sz + 0.03, 0.1, 0.07, 0.12, cBelly, 7, 5);
          }
        }
        // Bushy crackling tail
        mb.addSphere(0, 0.68, -0.68, 0.24, 0.24, 0.38, cMain, 10, 7);
        mb.addCone(0, 0.86, -0.98, 0.22, 0.03, 0.48, cEar, 8, -0.85, 0, 0);
        break;
      }

      case 'axolume': {
        // Plump pastel axolotl body
        mb.addSphere(0, 0.44, -0.05, 0.44, 0.34, 0.56, cMain, 12, 9);
        mb.addSphere(0, 0.36, 0.05, 0.34, 0.24, 0.42, cBelly, 10, 7);
        // Cute wide round head
        mb.addSphere(0, 0.76, 0.42, 0.48, 0.36, 0.42, cMain, 12, 9);
        addCuteEyes(mb, 0.22, 0.8, 0.78, 0.075, true);
        // 6 glowing coral gill fronds!
        for (const s of [-1, 1]) {
          mb.addCone(s * 0.56, 0.92, 0.36, 0.07, 0.02, 0.42, cAcc, 7, 0, 0, -s * 1.15);
          mb.addCone(s * 0.6, 0.76, 0.36, 0.07, 0.02, 0.44, cEar, 7, 0, 0, -s * 1.55);
          mb.addCone(s * 0.54, 0.6, 0.36, 0.065, 0.02, 0.38, cAcc, 7, 0, 0, -s * 1.95);
        }
        // Fin-like tail
        mb.addCone(0, 0.48, -0.78, 0.28, 0.04, 0.78, cMain, 10, -1.45, 0, 0);
        mb.addBox(0, 0.66, -0.68, 0.06, 0.32, 0.76, cEar, 0.15, 0, 0);
        // Stubby cute feet
        for (const sx of [-0.3, 0.3]) {
          for (const sz of [-0.26, 0.24]) {
            mb.addSphere(sx, 0.14, sz, 0.13, 0.12, 0.15, cMain, 8, 6);
          }
        }
        break;
      }

      case 'panbambu': {
        // Chubby Red Panda standing/trotting
        mb.addSphere(0, 0.54, 0, 0.44, 0.42, 0.44, cMain, 12, 9);
        mb.addSphere(0, 0.5, 0.22, 0.32, 0.3, 0.26, cBelly, 10, 7);
        // Round panda head
        mb.addSphere(0, 1.06, 0.12, 0.44, 0.38, 0.42, cMain, 12, 9);
        mb.addSphere(0, 0.96, 0.46, 0.22, 0.16, 0.16, cBelly, 9, 6);
        mb.addSphere(0, 0.99, 0.59, 0.065, 0.05, 0.05, DARK_EYE, 7, 5);
        // White eyebrow spots
        for (const s of [-1, 1]) {
          mb.addSphere(s * 0.16, 1.18, 0.46, 0.08, 0.055, 0.05, cBelly, 6, 5);
          // Round ears with cream trim
          mb.addSphere(s * 0.34, 1.38, 0.08, 0.14, 0.15, 0.1, cMain, 8, 6);
          mb.addSphere(s * 0.34, 1.38, 0.13, 0.09, 0.1, 0.06, cBelly, 7, 5);
        }
        addCuteEyes(mb, 0.18, 1.06, 0.49, 0.072, true);
        // Sprouting bamboo crest on head!
        mb.addCone(0, 1.54, 0.12, 0.05, 0.04, 0.32, cAcc, 7);
        mb.addSphere(-0.14, 1.66, 0.12, 0.16, 0.06, 0.09, cAcc, 7, 5);
        mb.addSphere(0.14, 1.68, 0.12, 0.16, 0.06, 0.09, cAcc, 7, 5);
        // Dark paws
        for (const s of [-1, 1]) {
          mb.addSphere(s * 0.24, 0.14, 0.1, 0.15, 0.14, 0.18, cEar, 8, 6);
          mb.addSphere(s * 0.42, 0.56, 0.14, 0.13, 0.16, 0.14, cEar, 8, 6);
        }
        // Striped fluffy red panda tail
        mb.addSphere(0, 0.46, -0.52, 0.22, 0.2, 0.24, cMain, 9, 6);
        mb.addSphere(0, 0.54, -0.76, 0.21, 0.19, 0.22, cBelly, 9, 6);
        mb.addSphere(0, 0.64, -0.98, 0.19, 0.18, 0.22, cMain, 9, 6);
        break;
      }

      case 'kitsunabi': {
        // Graceful ivory kitsune fox
        mb.addSphere(0, 0.54, -0.04, 0.38, 0.34, 0.52, cMain, 12, 9);
        // Crimson torii ribbon scarf
        mb.addSphere(0, 0.78, 0.22, 0.32, 0.16, 0.3, cAcc, 10, 7);
        // Head
        mb.addSphere(0, 1.06, 0.3, 0.38, 0.34, 0.38, cMain, 12, 9);
        mb.addCone(0, 0.98, 0.68, 0.14, 0.05, 0.26, cMain, 8, Math.PI * 0.5, 0, 0);
        mb.addSphere(0, 0.99, 0.81, 0.055, 0.045, 0.05, DARK_EYE, 6, 5);
        // Forehead spirit jewel
        mb.addSphere(0, 1.2, 0.62, 0.07, 0.09, 0.05, cAcc, 7, 5);
        addCuteEyes(mb, 0.18, 1.08, 0.62, 0.072, true);
        // Tall pointed ears with crimson tips
        for (const s of [-1, 1]) {
          mb.addCone(s * 0.26, 1.48, 0.26, 0.14, 0.02, 0.48, cMain, 8, 0, 0, -s * 0.22);
          mb.addCone(s * 0.31, 1.62, 0.26, 0.07, 0.015, 0.2, cAcc, 8, 0, 0, -s * 0.22);
        }
        // Slender legs
        for (const sx of [-0.2, 0.2]) {
          for (const sz of [-0.3, 0.22]) {
            mb.addCone(sx, 0.2, sz, 0.08, 0.1, 0.42, cMain, 8);
            mb.addSphere(sx, 0.06, sz, 0.085, 0.065, 0.1, cAcc, 7, 5);
          }
        }
        // THREE fanning lantern-flame tails!
        for (const angle of [-0.48, 0, 0.48]) {
          const tx = Math.sin(angle) * 0.55;
          const tz = -0.62 - Math.cos(angle) * 0.28;
          mb.addSphere(tx * 0.6, 0.66, -0.58, 0.2, 0.2, 0.26, cMain, 8, 6);
          mb.addCone(tx, 0.98, tz, 0.18, 0.02, 0.56, cEar, 8, -0.55, angle, 0);
        }
        break;
      }

      case 'tanukoi': {
        // Super round, cozy Tanuki
        mb.addSphere(0, 0.58, 0, 0.54, 0.48, 0.5, cMain, 12, 9);
        mb.addSphere(0, 0.52, 0.24, 0.4, 0.36, 0.32, cBelly, 10, 7);
        // Head
        mb.addSphere(0, 1.06, 0.08, 0.42, 0.36, 0.4, cMain, 12, 9);
        // Dark bandit eye mask
        mb.addBox(0, 1.08, 0.42, 0.54, 0.18, 0.12, cEar);
        addCuteEyes(mb, 0.16, 1.09, 0.49, 0.068, true);
        mb.addSphere(0, 0.98, 0.49, 0.12, 0.09, 0.1, cBelly, 7, 5);
        mb.addSphere(0, 1.01, 0.57, 0.055, 0.045, 0.05, DARK_EYE, 6, 5);
        // Round ears
        for (const s of [-1, 1]) mb.addSphere(s * 0.32, 1.34, 0.05, 0.12, 0.12, 0.09, cEar, 8, 6);
        // Giant lotus-leaf umbrella hat!
        mb.addCone(0, 1.48, 0.06, 0.68, 0.06, 0.26, cAcc, 14, 0.08, 0, 0.06);
        mb.addSphere(0, 1.62, 0.06, 0.08, 0.08, 0.08, [0.98, 0.85, 0.28], 7, 5);
        // Stubby arms & feet
        for (const s of [-1, 1]) {
          mb.addSphere(s * 0.26, 0.14, 0.08, 0.16, 0.13, 0.19, cEar, 8, 6);
          mb.addSphere(s * 0.5, 0.64, 0.15, 0.14, 0.15, 0.14, cEar, 8, 6);
        }
        // Big round tanuki tail
        mb.addSphere(0, 0.42, -0.62, 0.26, 0.24, 0.34, cMain, 9, 7);
        mb.addSphere(0, 0.46, -0.84, 0.18, 0.17, 0.18, cEar, 8, 6);
        break;
      }

      case 'scarabeam': {
        // Hovering golden scarab beetle
        mb.addSphere(0, 0.76, -0.05, 0.52, 0.34, 0.62, cMain, 14, 9);
        // Turquoise wing-case stripe
        mb.addBox(0, 0.94, -0.1, 0.14, 0.34, 0.92, cAcc);
        // Spread solar translucent-style wings
        for (const s of [-1, 1]) {
          mb.addSphere(s * 0.72, 0.96, -0.18, 0.44, 0.06, 0.28, cEar, 10, 6);
          mb.addSphere(s * 0.62, 0.92, -0.02, 0.3, 0.05, 0.18, cMain, 8, 5);
        }
        // Head & cute glowing eyes
        mb.addSphere(0, 0.72, 0.54, 0.34, 0.26, 0.28, cBelly, 10, 7);
        addCuteEyes(mb, 0.16, 0.76, 0.76, 0.072, false);
        // Golden mandibles cradling a floating mini Sun Orb!
        for (const s of [-1, 1]) {
          mb.addCone(s * 0.22, 0.74, 0.88, 0.07, 0.02, 0.38, cMain, 7, 1.35, -s * 0.35, 0);
        }
        mb.addSphere(0, 0.98, 1.0, 0.22, 0.22, 0.22, [1.0, 0.88, 0.32], 10, 8);
        // Hovering feet
        for (const s of [-1, 1]) {
          for (const sz of [-0.32, 0.0, 0.3]) {
            mb.addCone(s * 0.44, 0.46, sz, 0.06, 0.03, 0.28, cBelly, 6, 0, 0, s * 0.45);
          }
        }
        break;
      }

      case 'sphinxlet': {
        // Regal golden sphinx cub
        mb.addSphere(0, 0.54, -0.08, 0.4, 0.34, 0.56, cMain, 12, 9);
        mb.addSphere(0, 0.54, 0.24, 0.3, 0.28, 0.26, cBelly, 10, 7);
        // Head
        mb.addSphere(0, 1.02, 0.34, 0.38, 0.35, 0.38, cMain, 12, 9);
        addCuteEyes(mb, 0.18, 1.04, 0.68, 0.075, true);
        mb.addSphere(0, 0.95, 0.73, 0.055, 0.045, 0.05, [0.95, 0.5, 0.55], 6, 5);
        // Lapis & Gold Pharaoh Nemes Headdress!
        mb.addBox(0, 1.18, 0.28, 0.92, 0.22, 0.22, cAcc);
        for (const s of [-1, 1]) {
          mb.addBox(s * 0.44, 0.92, 0.26, 0.22, 0.46, 0.2, cAcc, 0, 0, -s * 0.14);
          mb.addBox(s * 0.44, 0.96, 0.29, 0.24, 0.08, 0.22, cEar, 0, 0, -s * 0.14);
          // Pointy cat ears poking above headdress
          mb.addCone(s * 0.26, 1.44, 0.32, 0.13, 0.02, 0.34, cMain, 7, 0, 0, -s * 0.15);
          // Starry feather wings!
          mb.addSphere(s * 0.66, 0.88, -0.18, 0.42, 0.12, 0.26, cBelly, 9, 6);
          mb.addSphere(s * 0.78, 0.96, -0.26, 0.34, 0.09, 0.2, cAcc, 8, 5);
        }
        mb.addSphere(0, 1.24, 0.62, 0.08, 0.09, 0.06, cEar, 7, 5);
        // Paws & tufted lion tail
        for (const sx of [-0.22, 0.22]) {
          for (const sz of [-0.36, 0.26]) {
            mb.addCone(sx, 0.2, sz, 0.09, 0.11, 0.38, cMain, 8);
            mb.addSphere(sx, 0.07, sz + 0.04, 0.11, 0.07, 0.13, cBelly, 7, 5);
          }
        }
        mb.addCone(0, 0.64, -0.78, 0.06, 0.04, 0.56, cMain, 7, -1.1, 0, 0);
        mb.addSphere(0, 0.84, -1.02, 0.15, 0.15, 0.18, cAcc, 8, 6);
        break;
      }

      case 'jackabolt': {
        // Nimble desert Jackalope
        mb.addSphere(0, 0.46, -0.05, 0.38, 0.36, 0.48, cMain, 12, 9);
        mb.addSphere(0, 0.44, 0.16, 0.28, 0.28, 0.28, cBelly, 10, 7);
        // Cute bunny head
        mb.addSphere(0, 0.92, 0.28, 0.36, 0.33, 0.36, cMain, 12, 9);
        addCuteEyes(mb, 0.17, 0.95, 0.6, 0.075, true);
        mb.addSphere(0, 0.88, 0.65, 0.06, 0.05, 0.05, BLUSH, 6, 5);
        // Tall upright rabbit ears + crackling golden antlers!
        for (const s of [-1, 1]) {
          mb.addCone(s * 0.18, 1.48, 0.18, 0.11, 0.04, 0.66, cMain, 8, -0.15, 0, -s * 0.12);
          mb.addCone(s * 0.18, 1.46, 0.23, 0.06, 0.02, 0.5, cEar, 7, -0.15, 0, -s * 0.12);
          // Antler main beam + tine
          mb.addCone(s * 0.28, 1.38, 0.36, 0.045, 0.02, 0.46, cAcc, 6, 0.18, 0, -s * 0.52);
          mb.addCone(s * 0.42, 1.46, 0.38, 0.032, 0.015, 0.24, cAcc, 6, 0.1, 0, -s * 0.12);
        }
        // Strong hind bunny feet & front paws
        for (const s of [-1, 1]) {
          mb.addSphere(s * 0.26, 0.13, -0.16, 0.15, 0.12, 0.26, cBelly, 8, 6);
          mb.addSphere(s * 0.2, 0.16, 0.28, 0.1, 0.14, 0.12, cMain, 7, 5);
        }
        // Cotton ball tail
        mb.addSphere(0, 0.48, -0.56, 0.2, 0.2, 0.2, WHITE, 9, 7);
        break;
      }

      case 'capybreeze': {
        // Ultimate chill round Capybara!
        mb.addSphere(0, 0.48, -0.04, 0.52, 0.42, 0.66, cMain, 12, 9);
        mb.addSphere(0, 0.38, 0.02, 0.42, 0.28, 0.52, cBelly, 10, 7);
        // Classic blocky-rounded capybara head
        mb.addBox(0, 0.84, 0.56, 0.54, 0.44, 0.62, cMain);
        mb.addSphere(0, 0.82, 0.82, 0.26, 0.2, 0.16, cBelly, 9, 7);
        // Chill half-closed zen eyes (horizontal dark bars + blush)
        for (const s of [-1, 1]) {
          mb.addBox(s * 0.27, 0.9, 0.64, 0.05, 0.045, 0.16, DARK_EYE);
          mb.addSphere(s * 0.28, 0.8, 0.68, 0.06, 0.04, 0.08, BLUSH, 6, 5);
          // Tiny rounded capybara ears
          mb.addSphere(s * 0.24, 1.1, 0.36, 0.09, 0.09, 0.07, cMain, 7, 5);
        }
        // Lily-pad leaf + golden Yuzu citrus balanced on head!
        mb.addDisc(0, 1.09, 0.56, 0.28, cEar, 12);
        mb.addSphere(0, 1.24, 0.56, 0.18, 0.16, 0.18, cAcc, 10, 8);
        mb.addSphere(0.06, 1.4, 0.56, 0.08, 0.04, 0.05, cEar, 6, 5);
        // Four sturdy stubby legs
        for (const sx of [-0.3, 0.3]) {
          for (const sz of [-0.36, 0.26]) {
            mb.addCone(sx, 0.15, sz, 0.12, 0.14, 0.3, cMain, 8);
          }
        }
        break;
      }

      case 'quetzalor': {
        // Hovering Feathered Sky-Serpent (Quetzalcoatl / Quetzal)
        // S-curved emerald body segments
        mb.addSphere(0, 0.92, 0.18, 0.32, 0.3, 0.36, cMain, 11, 8);
        mb.addSphere(0, 0.62, -0.1, 0.3, 0.28, 0.36, cMain, 11, 8);
        mb.addSphere(0, 0.44, -0.44, 0.24, 0.22, 0.34, cMain, 10, 7);
        mb.addSphere(0, 0.92, 0.34, 0.22, 0.2, 0.22, cBelly, 9, 6);
        // Crest dragonet head
        mb.addSphere(0, 1.28, 0.34, 0.34, 0.3, 0.38, cMain, 12, 9);
        mb.addSphere(0, 1.22, 0.66, 0.18, 0.12, 0.18, cEar, 8, 6);
        addCuteEyes(mb, 0.18, 1.32, 0.64, 0.078, true);
        // Crimson & Gold Quetzal Feather Crown
        for (let i = -2; i <= 2; i++) {
          mb.addCone(i * 0.12, 1.62, 0.22, 0.08, 0.02, 0.42, i % 2 === 0 ? cAcc : cEar, 6, -0.35, 0, -i * 0.22);
        }
        // Sweeping feathered wings!
        for (const s of [-1, 1]) {
          mb.addSphere(s * 0.66, 1.06, 0.0, 0.48, 0.1, 0.28, cMain, 10, 6);
          mb.addSphere(s * 0.96, 1.12, -0.1, 0.36, 0.08, 0.22, cAcc, 9, 5);
          mb.addSphere(s * 0.78, 1.0, 0.12, 0.28, 0.07, 0.16, cEar, 8, 5);
        }
        // Long streaming emerald & crimson tail plumes
        mb.addCone(-0.14, 0.56, -0.96, 0.12, 0.02, 0.96, cMain, 7, -1.35, -0.2, 0);
        mb.addCone(0.14, 0.62, -0.96, 0.12, 0.02, 0.96, cAcc, 7, -1.28, 0.2, 0);
        break;
      }

      case 'pingulet': {
        // Plump Chibi Emperor Penguin with ice crest
        mb.addSphere(0, 0.58, 0, 0.46, 0.54, 0.44, cMain, 12, 9);
        mb.addSphere(0, 0.54, 0.22, 0.36, 0.42, 0.28, cBelly, 10, 8);
        // Cozy cyan-frost scarf
        mb.addSphere(0, 0.92, 0.02, 0.4, 0.12, 0.38, cEar, 10, 6);
        // Round head
        mb.addSphere(0, 1.18, 0.04, 0.38, 0.35, 0.36, cMain, 12, 9);
        mb.addSphere(0, 1.14, 0.22, 0.28, 0.25, 0.22, cBelly, 10, 7);
        addCuteEyes(mb, 0.17, 1.2, 0.38, 0.074, true);
        // Cute orange beak
        mb.addCone(0, 1.12, 0.48, 0.12, 0.02, 0.24, cAcc, 8, Math.PI * 0.52, 0, 0);
        // Ice crystal crown crest
        mb.addCone(0, 1.62, 0.04, 0.1, 0.015, 0.34, cEar, 6);
        mb.addCone(-0.14, 1.54, 0.04, 0.07, 0.015, 0.24, cEar, 6, 0, 0, 0.38);
        mb.addCone(0.14, 1.54, 0.04, 0.07, 0.015, 0.24, cEar, 6, 0, 0, -0.38);
        // Flippers & orange feet
        for (const s of [-1, 1]) {
          mb.addSphere(s * 0.5, 0.62, 0.02, 0.14, 0.32, 0.12, cMain, 8, 6);
          mb.addSphere(s * 0.22, 0.08, 0.14, 0.15, 0.08, 0.22, cAcc, 8, 5);
        }
        break;
      }

      case 'yetibell': {
        // Big fluffy snow yeti with glacial horns & mountain bell
        mb.addSphere(0, 0.68, 0, 0.58, 0.6, 0.52, cMain, 12, 9);
        mb.addSphere(0, 0.62, 0.28, 0.42, 0.44, 0.3, cBelly, 10, 7);
        // Head merged smoothly into fluffy shoulders
        mb.addSphere(0, 1.26, 0.08, 0.44, 0.38, 0.42, cMain, 12, 9);
        mb.addSphere(0, 1.22, 0.34, 0.3, 0.22, 0.18, cBelly, 10, 7);
        addCuteEyes(mb, 0.16, 1.26, 0.49, 0.072, true);
        // Curved glacier-blue horns
        for (const s of [-1, 1]) {
          mb.addCone(s * 0.36, 1.62, 0.08, 0.12, 0.03, 0.42, cAcc, 8, 0, 0, -s * 0.45);
          // Big plush yeti arms & feet
          mb.addSphere(s * 0.66, 0.72, 0.12, 0.22, 0.32, 0.22, cMain, 9, 7);
          mb.addSphere(s * 0.68, 0.44, 0.18, 0.18, 0.16, 0.18, cAcc, 8, 6);
          mb.addSphere(s * 0.28, 0.14, 0.08, 0.2, 0.16, 0.24, cAcc, 8, 6);
        }
        // Golden mountain bell on collar!
        mb.addSphere(0, 0.94, 0.48, 0.16, 0.16, 0.16, cEar, 9, 7);
        break;
      }

      case 'valkyraven': {
        // Storm-winged Nordic Raven
        mb.addSphere(0, 0.68, 0, 0.4, 0.46, 0.46, cMain, 12, 9);
        mb.addSphere(0, 0.66, 0.22, 0.28, 0.34, 0.26, cBelly, 10, 7);
        // Golden rune collar
        mb.addSphere(0, 0.98, 0.08, 0.32, 0.1, 0.32, cAcc, 10, 6);
        // Proud raven head
        mb.addSphere(0, 1.24, 0.12, 0.32, 0.3, 0.34, cMain, 12, 9);
        addCuteEyes(mb, 0.16, 1.28, 0.4, 0.07, false);
        // Glowing lightning eyes overlay
        for (const s of [-1, 1]) {
          mb.addSphere(s * 0.16, 1.28, 0.44, 0.045, 0.045, 0.03, cAcc, 6, 5);
        }
        // Golden rune beak
        mb.addCone(0, 1.2, 0.54, 0.11, 0.02, 0.34, cAcc, 8, Math.PI * 0.54, 0, 0);
        // Valkyrie winged brow feathers & wide storm wings!
        for (const s of [-1, 1]) {
          mb.addCone(s * 0.28, 1.48, 0.12, 0.08, 0.02, 0.38, cEar, 6, 0, 0, -s * 0.65);
          mb.addSphere(s * 0.68, 0.88, -0.06, 0.52, 0.12, 0.28, cMain, 10, 6);
          mb.addSphere(s * 0.96, 0.96, -0.12, 0.34, 0.09, 0.2, cEar, 8, 5);
          mb.addCone(s * 0.16, 0.14, 0.06, 0.06, 0.04, 0.26, cAcc, 6);
        }
        // Frost tail feathers
        mb.addCone(0, 0.54, -0.62, 0.22, 0.06, 0.52, cEar, 8, -1.25, 0, 0);
        break;
      }

      case 'kirinova': {
        // Mythic Celestial Qilin / Kirin!
        mb.addSphere(0, 0.68, -0.06, 0.38, 0.34, 0.58, cMain, 12, 9);
        // Flowing starlight mane along neck & back
        mb.addSphere(0, 0.96, 0.2, 0.26, 0.32, 0.28, cEar, 10, 7);
        mb.addSphere(0, 0.92, -0.18, 0.24, 0.24, 0.32, cEar, 9, 7);
        // Graceful head
        mb.addSphere(0, 1.32, 0.42, 0.34, 0.3, 0.38, cMain, 12, 9);
        mb.addSphere(0, 1.24, 0.72, 0.17, 0.14, 0.2, cBelly, 8, 6);
        addCuteEyes(mb, 0.18, 1.35, 0.7, 0.075, true);
        // Radiant Golden Antler Crown + Forehead Star!
        mb.addSphere(0, 1.48, 0.68, 0.09, 0.09, 0.09, cAcc, 8, 6);
        for (const s of [-1, 1]) {
          mb.addCone(s * 0.24, 1.78, 0.34, 0.055, 0.02, 0.62, cAcc, 7, -0.15, 0, -s * 0.38);
          mb.addCone(s * 0.42, 1.88, 0.32, 0.038, 0.015, 0.32, cAcc, 6, 0, 0, -s * 0.08);
          // Celestial cloud-wings
          mb.addSphere(s * 0.56, 0.94, -0.05, 0.34, 0.12, 0.26, cBelly, 9, 6);
        }
        // Slender legs with golden hooves
        for (const sx of [-0.2, 0.2]) {
          for (const sz of [-0.36, 0.26]) {
            mb.addCone(sx, 0.28, sz, 0.075, 0.095, 0.54, cMain, 8);
            mb.addCone(sx, 0.06, sz, 0.09, 0.08, 0.12, cAcc, 8);
          }
        }
        // Starlit billowing tail
        mb.addSphere(0, 0.86, -0.78, 0.24, 0.26, 0.32, cEar, 10, 7);
        mb.addSphere(0, 1.04, -0.98, 0.18, 0.18, 0.22, cAcc, 8, 6);
        break;
      }

      default: {
        mb.addSphere(0, 0.6, 0, 0.5, 0.5, 0.5, cMain, 12, 9);
        addCuteEyes(mb, 0.2, 0.68, 0.44, 0.08, true);
      }
    }

    return mb.toData();
  }

  // Stylized Chibi Human (Player Explorer or NPC / Regional Champion)
  function buildHumanMeshData(opts = {}) {
    const outfit = hexToRgb(opts.outfitColor || '#2f8cff');
    const hat = hexToRgb(opts.hatColor || '#ff4e50');
    const skin = hexToRgb(opts.skinColor || '#ffdfc4');
    const hair = hexToRgb(opts.hairColor || '#402c22');
    const pants = hexToRgb(opts.pantsColor || '#334466');
    const pack = hexToRgb(opts.packColor || '#ffbe3d');
    const mb = createMeshBuilder();

    // Boots & legs
    for (const s of [-1, 1]) {
      mb.addCone(s * 0.16, 0.26, 0, 0.11, 0.12, 0.42, pants, 8);
      mb.addSphere(s * 0.16, 0.09, 0.06, 0.12, 0.09, 0.17, hat, 8, 6);
    }
    // Tunic / Torso
    mb.addCone(0, 0.72, 0, 0.32, 0.25, 0.56, outfit, 10);
    // White explorer scarf
    mb.addSphere(0, 0.98, 0.02, 0.28, 0.09, 0.28, WHITE, 10, 6);
    // Arms
    for (const s of [-1, 1]) {
      mb.addCone(s * 0.34, 0.74, 0, 0.09, 0.1, 0.4, outfit, 8, 0, 0, s * 0.22);
      mb.addSphere(s * 0.39, 0.54, 0.02, 0.095, 0.095, 0.095, skin, 7, 6);
    }
    // Adventure Backpack
    mb.addBox(0, 0.78, -0.28, 0.4, 0.44, 0.22, pack);
    mb.addBox(0, 1.03, -0.28, 0.44, 0.12, 0.16, [0.32, 0.8, 0.58]); // rolled adventure mat
    // Oversized Chibi Head
    mb.addSphere(0, 1.34, 0.02, 0.38, 0.36, 0.36, skin, 12, 9);
    // Hair tuft & back
    mb.addSphere(0, 1.4, -0.06, 0.4, 0.35, 0.35, hair, 10, 8);
    addCuteEyes(mb, 0.15, 1.33, 0.35, 0.062, true);
    // Stylish Cap with brim & emblem
    mb.addSphere(0, 1.54, 0.0, 0.41, 0.24, 0.4, hat, 12, 8);
    mb.addBox(0, 1.5, 0.32, 0.46, 0.07, 0.26, hat, 0.14, 0, 0);
    mb.addSphere(0, 1.62, 0.35, 0.09, 0.09, 0.06, [1.0, 0.88, 0.35], 7, 5);

    return mb.toData();
  }

  // Capture Orb (Terra Orb)
  function buildOrbMeshData(tier = 'normal') {
    const mb = createMeshBuilder();
    const topCol = tier === 'great' ? [0.22, 0.62, 1.0] : tier === 'ultra' ? [1.0, 0.78, 0.18] : [0.98, 0.34, 0.32];
    const botCol = [0.98, 0.98, 1.0];
    const band = [0.16, 0.18, 0.24];
    mb.addSphere(0, 0.04, 0, 0.26, 0.24, 0.26, topCol, 12, 8);
    mb.addSphere(0, -0.04, 0, 0.255, 0.23, 0.255, botCol, 12, 8);
    mb.addCone(0, 0, 0, 0.275, 0.275, 0.06, band, 14);
    mb.addSphere(0, 0, 0.25, 0.085, 0.085, 0.05, band, 8, 6);
    mb.addSphere(0, 0, 0.27, 0.055, 0.055, 0.04, [0.42, 0.95, 1.0], 8, 6);
    return mb.toData();
  }

  // ---- World Diorama Prop Builders ----
  function buildPropMeshes(renderer) {
    const props = {};

    // 1. Cozy Pastel Town Cottage
    const buildHouse = (roofHex, wallHex) => {
      const mb = createMeshBuilder();
      const roof = hexToRgb(roofHex);
      const wall = hexToRgb(wallHex);
      const wood = [0.55, 0.38, 0.24];
      const win = [0.68, 0.92, 1.0];
      mb.addBox(0, 1.4, 0, 4.6, 2.8, 3.8, wall);
      // Stone foundation
      mb.addBox(0, 0.25, 0, 4.8, 0.5, 4.0, [0.76, 0.76, 0.78]);
      // Pitched cozy roof (layered stepped prism look)
      mb.addCone(0, 3.65, 0, 3.6, 0.35, 2.1, roof, 4, 0, Math.PI * 0.25, 0);
      // Door & windows
      mb.addBox(0, 0.95, 1.94, 0.95, 1.6, 0.12, wood);
      mb.addBox(-1.35, 1.5, 1.94, 0.85, 0.85, 0.12, win);
      mb.addBox(1.35, 1.5, 1.94, 0.85, 0.85, 0.12, win);
      // Awning
      mb.addBox(0, 1.92, 2.22, 1.5, 0.18, 0.6, roof, 0.25, 0, 0);
      // Chimney
      mb.addBox(1.5, 4.1, -0.7, 0.6, 1.3, 0.6, [0.82, 0.56, 0.46]);
      return renderer.uploadMesh(mb.toData());
    };
    props.houseCoral = buildHouse('#f26a5b', '#fff6e6');
    props.houseMint  = buildHouse('#48c496', '#fffaf0');
    props.houseSky   = buildHouse('#4b96f2', '#f7fbff');

    // 2. Healing Fountain (Starter Town centerpiece)
    {
      const mb = createMeshBuilder();
      const stone = [0.88, 0.9, 0.94];
      const water = [0.28, 0.86, 0.98];
      mb.addCone(0, 0.35, 0, 2.6, 2.4, 0.7, stone, 16);
      mb.addDisc(0, 0.68, 0, 2.2, water, 16);
      mb.addCone(0, 1.35, 0, 0.7, 0.5, 1.4, stone, 12);
      mb.addCone(0, 2.0, 0, 1.35, 1.2, 0.35, stone, 14);
      mb.addDisc(0, 2.18, 0, 1.1, water, 14);
      mb.addSphere(0, 2.85, 0, 0.42, 0.52, 0.42, [1.0, 0.48, 0.65], 10, 8); // glowing healing crystal
      props.fountain = renderer.uploadMesh(mb.toData());
    }

    // 3. Fast-Travel World Compass Portal
    {
      const mb = createMeshBuilder();
      const gold = [0.98, 0.78, 0.26];
      const stone = [0.92, 0.91, 0.88];
      const lapis = [0.24, 0.56, 0.96];
      mb.addCone(0, 0.22, 0, 2.5, 2.2, 0.44, stone, 16);
      mb.addDisc(0, 0.45, 0, 1.85, lapis, 16);
      // Four compass pillars
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        mb.addCone(Math.cos(a) * 1.9, 1.3, Math.sin(a) * 1.9, 0.22, 0.16, 1.8, stone, 8);
        mb.addSphere(Math.cos(a) * 1.9, 2.3, Math.sin(a) * 1.9, 0.22, 0.22, 0.22, gold, 8, 6);
      }
      // Arch ring & floating globe
      mb.addSphere(0, 2.55, 0, 0.78, 0.78, 0.78, [0.28, 0.72, 0.98], 14, 10);
      mb.addSphere(0.32, 2.74, 0.55, 0.34, 0.28, 0.24, [0.38, 0.82, 0.46], 8, 6);
      mb.addSphere(-0.42, 2.46, 0.48, 0.36, 0.24, 0.24, [0.95, 0.82, 0.42], 8, 6);
      mb.addSphere(0.1, 2.58, -0.58, 0.38, 0.32, 0.26, [0.38, 0.82, 0.46], 8, 6);
      props.portal = renderer.uploadMesh(mb.toData());
    }

    // 4. Stylized Trees (Oak, Sakura, Palm, Jungle, Pine)
    {
      // Lush Oak Tree (Compass Town)
      const mb = createMeshBuilder();
      mb.addCone(0, 1.1, 0, 0.42, 0.28, 2.2, [0.54, 0.36, 0.22], 8);
      mb.addSphere(0, 2.7, 0, 1.45, 1.25, 1.45, [0.28, 0.76, 0.38], 10, 8);
      mb.addSphere(-0.7, 2.35, 0.4, 0.95, 0.85, 0.95, [0.36, 0.82, 0.44], 9, 7);
      mb.addSphere(0.72, 2.42, -0.35, 0.92, 0.82, 0.92, [0.24, 0.7, 0.34], 9, 7);
      props.treeOak = renderer.uploadMesh(mb.toData());
    }
    {
      // Cherry Blossom Sakura Tree
      const mb = createMeshBuilder();
      mb.addCone(0, 1.2, 0, 0.4, 0.25, 2.4, [0.46, 0.31, 0.26], 8);
      mb.addSphere(0, 2.85, 0, 1.55, 1.1, 1.55, [1.0, 0.72, 0.84], 10, 8);
      mb.addSphere(-0.85, 2.5, 0.45, 1.0, 0.78, 1.0, [1.0, 0.8, 0.89], 9, 7);
      mb.addSphere(0.82, 2.6, -0.38, 1.05, 0.82, 1.05, [0.98, 0.62, 0.78], 9, 7);
      props.treeSakura = renderer.uploadMesh(mb.toData());
    }
    {
      // Desert Date Palm
      const mb = createMeshBuilder();
      mb.addCone(0, 1.0, 0, 0.34, 0.26, 2.0, [0.68, 0.48, 0.28], 8, 0.08, 0, 0.06);
      mb.addCone(0.14, 2.7, 0.12, 0.26, 0.2, 1.7, [0.72, 0.52, 0.31], 8, 0.05, 0, -0.05);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        mb.addBox(0.14 + Math.cos(a) * 0.95, 3.45, 0.12 + Math.sin(a) * 0.95, 1.7, 0.14, 0.52, [0.34, 0.76, 0.38], 0, -a, -0.28);
      }
      props.treePalm = renderer.uploadMesh(mb.toData());
    }
    {
      // Giant Emerald Jungle Tree
      const mb = createMeshBuilder();
      mb.addCone(0, 1.7, 0, 0.62, 0.38, 3.4, [0.46, 0.32, 0.2], 9);
      mb.addSphere(0, 3.7, 0, 1.95, 1.15, 1.95, [0.16, 0.68, 0.42], 10, 8);
      mb.addSphere(-1.05, 3.25, 0.55, 1.25, 0.82, 1.25, [0.24, 0.78, 0.48], 9, 7);
      mb.addSphere(0.95, 3.35, -0.5, 1.2, 0.85, 1.2, [0.12, 0.58, 0.36], 9, 7);
      props.treeJungle = renderer.uploadMesh(mb.toData());
    }
    {
      // Frostfjord Snowy Pine
      const mb = createMeshBuilder();
      mb.addCone(0, 0.6, 0, 0.32, 0.24, 1.2, [0.42, 0.28, 0.2], 8);
      mb.addCone(0, 1.7, 0, 1.45, 0.18, 1.8, [0.18, 0.52, 0.46], 9);
      mb.addCone(0, 2.7, 0, 1.15, 0.15, 1.6, [0.22, 0.6, 0.52], 9);
      mb.addCone(0, 3.55, 0, 0.8, 0.06, 1.25, [0.92, 0.97, 1.0], 9);
      props.treePine = renderer.uploadMesh(mb.toData());
    }

    // 5. Landmark Props: Torii Gate, Obelisk, Jungle Ruin Pillar, Ice Crystal, Rock, Flower
    {
      const mb = createMeshBuilder();
      const red = [0.92, 0.24, 0.22];
      const dark = [0.18, 0.16, 0.2];
      mb.addCone(-1.7, 1.8, 0, 0.24, 0.2, 3.6, red, 8);
      mb.addCone(1.7, 1.8, 0, 0.24, 0.2, 3.6, red, 8);
      mb.addBox(0, 3.55, 0, 4.7, 0.32, 0.46, red);
      mb.addBox(0, 3.78, 0, 5.1, 0.18, 0.56, dark);
      mb.addBox(0, 2.85, 0, 3.8, 0.24, 0.3, red);
      mb.addBox(0, 3.2, 0, 0.45, 0.55, 0.34, dark);
      props.torii = renderer.uploadMesh(mb.toData());
    }
    {
      const mb = createMeshBuilder();
      const sand = [0.92, 0.78, 0.52];
      const gold = [1.0, 0.82, 0.28];
      mb.addBox(0, 0.35, 0, 1.5, 0.7, 1.5, [0.82, 0.68, 0.44]);
      mb.addCone(0, 2.35, 0, 0.65, 0.36, 3.4, sand, 4, 0, Math.PI * 0.25, 0);
      mb.addCone(0, 4.38, 0, 0.36, 0.02, 0.7, gold, 4, 0, Math.PI * 0.25, 0);
      props.obelisk = renderer.uploadMesh(mb.toData());
    }
    {
      const mb = createMeshBuilder();
      const mossStone = [0.58, 0.66, 0.56];
      const teal = [0.24, 0.84, 0.74];
      mb.addBox(0, 0.4, 0, 1.8, 0.8, 1.8, mossStone);
      mb.addBox(0, 1.5, 0, 1.2, 1.5, 1.2, [0.66, 0.72, 0.62]);
      mb.addBox(0, 2.45, 0, 1.45, 0.4, 1.45, mossStone);
      mb.addSphere(0, 3.05, 0, 0.38, 0.38, 0.38, teal, 9, 7);
      props.ruinPillar = renderer.uploadMesh(mb.toData());
    }
    {
      const mb = createMeshBuilder();
      const ice1 = [0.58, 0.92, 1.0];
      const ice2 = [0.78, 0.97, 1.0];
      mb.addCone(0, 1.35, 0, 0.56, 0.04, 2.7, ice1, 6);
      mb.addCone(-0.55, 0.9, 0.22, 0.38, 0.03, 1.8, ice2, 6, 0.15, 0, 0.32);
      mb.addCone(0.52, 0.82, -0.18, 0.35, 0.03, 1.65, ice1, 6, -0.1, 0, -0.28);
      props.iceCrystal = renderer.uploadMesh(mb.toData());
    }
    {
      const mb = createMeshBuilder();
      mb.addSphere(0, 0.42, 0, 0.85, 0.58, 0.74, [0.64, 0.68, 0.72], 8, 6);
      mb.addSphere(0.55, 0.28, 0.28, 0.45, 0.34, 0.42, [0.56, 0.6, 0.65], 7, 5);
      props.rock = renderer.uploadMesh(mb.toData());
    }
    {
      const mb = createMeshBuilder();
      const cols = [[1.0, 0.55, 0.72], [1.0, 0.86, 0.32], [0.58, 0.82, 1.0]];
      mb.addCone(0, 0.12, 0, 0.35, 0.18, 0.24, [0.3, 0.78, 0.4], 7);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        mb.addSphere(Math.cos(a) * 0.2, 0.28, Math.sin(a) * 0.2, 0.14, 0.1, 0.14, cols[i], 7, 5);
      }
      props.flowers = renderer.uploadMesh(mb.toData());
    }
    {
      // Floating beacon ring / exclamation marker above Champions & Tamers
      const mb = createMeshBuilder();
      mb.addCone(0, 0.45, 0, 0.18, 0.04, 0.46, [1.0, 0.84, 0.24], 6);
      mb.addCone(0, 0.08, 0, 0.04, 0.18, 0.28, [1.0, 0.65, 0.18], 6);
      props.markerGold = renderer.uploadMesh(mb.toData());
    }
    {
      const mb = createMeshBuilder();
      mb.addSphere(0, 0.3, 0, 0.22, 0.22, 0.22, [1.0, 0.38, 0.45], 8, 6);
      mb.addCone(0, -0.02, 0, 0.03, 0.14, 0.26, [1.0, 0.38, 0.45], 6);
      props.markerRed = renderer.uploadMesh(mb.toData());
    }

    // Orbs
    props.orbNormal = renderer.uploadMesh(buildOrbMeshData('normal'));
    props.orbGreat  = renderer.uploadMesh(buildOrbMeshData('great'));
    props.orbUltra  = renderer.uploadMesh(buildOrbMeshData('ultra'));

    return props;
  }

  class ModelLibrary {
    constructor(renderer) {
      this.renderer = renderer;
      this.creatures = {};
      this.humans = {};
      this.props = buildPropMeshes(renderer);
      this.playerMesh = renderer.uploadMesh(buildHumanMeshData({
        outfitColor: '#2d8cff',
        hatColor: '#ff4f5a',
        packColor: '#ffc83d'
      }));
    }

    getCreature(speciesId, shiny = false) {
      const key = speciesId + (shiny ? '_shiny' : '');
      if (!this.creatures[key]) {
        this.creatures[key] = this.renderer.uploadMesh(buildCreatureMeshData(speciesId, shiny));
      }
      return this.creatures[key];
    }

    getHuman(key, opts) {
      if (!this.humans[key]) {
        this.humans[key] = this.renderer.uploadMesh(buildHumanMeshData(opts));
      }
      return this.humans[key];
    }
  }

  global.ModelLibrary = ModelLibrary;
})(window);
