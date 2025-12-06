/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { VoxelData } from '../types';
import { COLORS, CONFIG } from './voxelConstants';

// Helper to prevent overlapping voxels
function setBlock(map: Map<string, VoxelData>, x: number, y: number, z: number, color: number) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    const key = `${rx},${ry},${rz}`;
    map.set(key, { x: rx, y: ry, z: rz, color });
}

function generateSphere(map: Map<string, VoxelData>, cx: number, cy: number, cz: number, r: number, col: number, sy = 1) {
    const r2 = r * r;
    const xMin = Math.floor(cx - r);
    const xMax = Math.ceil(cx + r);
    const yMin = Math.floor(cy - r * sy);
    const yMax = Math.ceil(cy + r * sy);
    const zMin = Math.floor(cz - r);
    const zMax = Math.ceil(cz + r);

    for (let x = xMin; x <= xMax; x++) {
        for (let y = yMin; y <= yMax; y++) {
            for (let z = zMin; z <= zMax; z++) {
                const dx = x - cx;
                const dy = (y - cy) / sy;
                const dz = z - cz;
                if (dx * dx + dy * dy + dz * dz <= r2) {
                    setBlock(map, x, y, z, col);
                }
            }
        }
    }
}

export const Generators = {
    Eagle: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        // Branch
        for (let x = -8; x < 8; x++) {
            const y = Math.sin(x * 0.2) * 1.5;
            const z = Math.cos(x * 0.1) * 1.5;
            generateSphere(map, x, y, z, 1.8, COLORS.WOOD);
            if (Math.random() > 0.7) generateSphere(map, x, y + 2, z + (Math.random() - 0.5) * 3, 1.5, COLORS.GREEN);
        }
        // Body
        const EX = 0, EY = 2, EZ = 2;
        generateSphere(map, EX, EY + 6, EZ, 4.5, COLORS.DARK, 1.4);
        // Chest
        for (let x = EX - 2; x <= EX + 2; x++) for (let y = EY + 4; y <= EY + 9; y++) setBlock(map, x, y, EZ + 3, COLORS.LIGHT);
        // Wings (Rough approximation)
        for (let x of [-4, -3, 3, 4]) for (let y = EY + 4; y <= EY + 10; y++) for (let z = EZ - 2; z <= EZ + 3; z++) setBlock(map, x, y, z, COLORS.DARK);
        // Tail
        for (let x = EX - 2; x <= EX + 2; x++) for (let y = EY; y <= EY + 4; y++) for (let z = EZ - 5; z <= EZ - 3; z++) setBlock(map, x, y, z, COLORS.WHITE);
        // Head
        const HY = EY + 12, HZ = EZ + 1;
        generateSphere(map, EX, HY, HZ, 2.8, COLORS.WHITE);
        generateSphere(map, EX, HY - 2, HZ, 2.5, COLORS.WHITE);
        // Talons
        [[-2, 0], [-2, 1], [2, 0], [2, 1]].forEach(o => setBlock(map, EX + o[0], EY + o[1], EZ, COLORS.TALON));
        // Beak
        [[0, 1], [0, 2], [1, 1], [-1, 1]].forEach(o => setBlock(map, EX + o[0], HY, HZ + 2 + o[1], COLORS.GOLD));
        setBlock(map, EX, HY - 1, HZ + 3, COLORS.GOLD);
        // Eyes
        [[-1.5, COLORS.BLACK], [1.5, COLORS.BLACK]].forEach(o => setBlock(map, EX + o[0], HY + 0.5, HZ + 1.5, o[1]));
        [[-1.5, COLORS.WHITE], [1.5, COLORS.WHITE]].forEach(o => setBlock(map, EX + o[0], HY + 1.5, HZ + 1.5, o[1]));

        return Array.from(map.values());
    },

    Cat: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const CY = CONFIG.FLOOR_Y + 1; const CX = 0, CZ = 0;
        // Paws
        generateSphere(map, CX - 3, CY + 2, CZ, 2.2, COLORS.DARK, 1.2);
        generateSphere(map, CX + 3, CY + 2, CZ, 2.2, COLORS.DARK, 1.2);
        // Body
        for (let y = 0; y < 7; y++) {
            const r = 3.5 - (y * 0.2);
            generateSphere(map, CX, CY + 2 + y, CZ, r, COLORS.DARK);
            generateSphere(map, CX, CY + 2 + y, CZ + 2, r * 0.6, COLORS.WHITE);
        }
        // Legs
        for (let y = 0; y < 5; y++) {
            setBlock(map, CX - 1.5, CY + y, CZ + 3, COLORS.WHITE); setBlock(map, CX + 1.5, CY + y, CZ + 3, COLORS.WHITE);
            setBlock(map, CX - 1.5, CY + y, CZ + 2, COLORS.WHITE); setBlock(map, CX + 1.5, CY + y, CZ + 2, COLORS.WHITE);
        }
        // Head
        const CHY = CY + 9;
        generateSphere(map, CX, CHY, CZ, 3.2, COLORS.LIGHT, 0.8);
        // Ears
        [[-2, 1], [2, 1]].forEach(side => {
            setBlock(map, CX + side[0], CHY + 3, CZ, COLORS.DARK); setBlock(map, CX + side[0] * 0.8, CHY + 3, CZ + 1, COLORS.WHITE);
            setBlock(map, CX + side[0], CHY + 4, CZ, COLORS.DARK);
        });
        // Tail
        for (let i = 0; i < 12; i++) {
            const a = i * 0.3, tx = Math.cos(a) * 4.5, tz = Math.sin(a) * 4.5;
            if (tz > -2) { setBlock(map, CX + tx, CY, CZ + tz, COLORS.DARK); setBlock(map, CX + tx, CY + 1, CZ + tz, COLORS.DARK); }
        }
        // Face
        setBlock(map, CX - 1, CHY + 0.5, CZ + 2.5, COLORS.GOLD); setBlock(map, CX + 1, CHY + 0.5, CZ + 2.5, COLORS.GOLD);
        setBlock(map, CX - 1, CHY + 0.5, CZ + 3, COLORS.BLACK); setBlock(map, CX + 1, CHY + 0.5, CZ + 3, COLORS.BLACK);
        setBlock(map, CX, CHY, CZ + 3, COLORS.TALON);
        return Array.from(map.values());
    },

    Rabbit: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const LOG_Y = CONFIG.FLOOR_Y + 2.5;
        const RX = 0, RZ = 0;
        // Log
        for (let x = -6; x <= 6; x++) {
            const radius = 2.8 + Math.sin(x * 0.5) * 0.2;
            generateSphere(map, x, LOG_Y, 0, radius, COLORS.DARK);
            if (x === -6 || x === 6) generateSphere(map, x, LOG_Y, 0, radius - 0.5, COLORS.WOOD);
            if (Math.random() > 0.8) setBlock(map, x, LOG_Y + radius, (Math.random() - 0.5) * 2, COLORS.GREEN);
        }
        // Body
        const BY = LOG_Y + 2.5;
        generateSphere(map, RX - 1.5, BY + 1.5, RZ - 1.5, 1.8, COLORS.WHITE);
        generateSphere(map, RX + 1.5, BY + 1.5, RZ - 1.5, 1.8, COLORS.WHITE);
        generateSphere(map, RX, BY + 2, RZ, 2.2, COLORS.WHITE, 0.8);
        generateSphere(map, RX, BY + 2.5, RZ + 1.5, 1.5, COLORS.WHITE);
        setBlock(map, RX - 1.2, BY, RZ + 2.2, COLORS.LIGHT); setBlock(map, RX + 1.2, BY, RZ + 2.2, COLORS.LIGHT);
        setBlock(map, RX - 2.2, BY, RZ - 0.5, COLORS.WHITE); setBlock(map, RX + 2.2, BY, RZ - 0.5, COLORS.WHITE);
        generateSphere(map, RX, BY + 1.5, RZ - 2.5, 1.0, COLORS.WHITE);
        // Head
        const HY = BY + 4.5; const HZ = RZ + 1;
        generateSphere(map, RX, HY, HZ, 1.7, COLORS.WHITE);
        generateSphere(map, RX - 1.1, HY - 0.5, HZ + 0.5, 1.0, COLORS.WHITE);
        generateSphere(map, RX + 1.1, HY - 0.5, HZ + 0.5, 1.0, COLORS.WHITE);
        // Ears
        for (let y = 0; y < 5; y++) {
            const curve = y * 0.2;
            setBlock(map, RX - 0.8, HY + 1.5 + y, HZ - curve, COLORS.WHITE); setBlock(map, RX - 1.2, HY + 1.5 + y, HZ - curve, COLORS.WHITE);
            setBlock(map, RX - 1.0, HY + 1.5 + y, HZ - curve + 0.5, COLORS.LIGHT);
            setBlock(map, RX + 0.8, HY + 1.5 + y, HZ - curve, COLORS.WHITE); setBlock(map, RX + 1.2, HY + 1.5 + y, HZ - curve, COLORS.WHITE);
            setBlock(map, RX + 1.0, HY + 1.5 + y, HZ - curve + 0.5, COLORS.LIGHT);
        }
        setBlock(map, RX - 0.8, HY + 0.2, HZ + 1.5, COLORS.BLACK); setBlock(map, RX + 0.8, HY + 0.2, HZ + 1.5, COLORS.BLACK);
        setBlock(map, RX, HY - 0.5, HZ + 1.8, COLORS.TALON);
        return Array.from(map.values());
    },

    Twins: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        function buildMiniEagle(offsetX: number, offsetZ: number, mirror: boolean) {
            // Branch
            for (let x = -5; x < 5; x++) {
                const y = Math.sin(x * 0.4) * 0.5;
                generateSphere(map, offsetX + x, y, offsetZ, 1.2, COLORS.WOOD);
                if (Math.random() > 0.8) generateSphere(map, offsetX + x, y + 1, offsetZ, 1, COLORS.GREEN);
            }
            const EX = offsetX, EY = 1.5, EZ = offsetZ;
            generateSphere(map, EX, EY + 4, EZ, 3.0, COLORS.DARK, 1.4);
            for (let x = EX - 1; x <= EX + 1; x++) for (let y = EY + 2; y <= EY + 6; y++) setBlock(map, x, y, EZ + 2, COLORS.LIGHT);
            for (let x = EX - 1; x <= EX + 1; x++) for (let y = EY + 2; y <= EY + 3; y++) setBlock(map, x, y, EZ - 3, COLORS.WHITE);
            for (let y = EY + 2; y <= EY + 6; y++) for (let z = EZ - 1; z <= EZ + 2; z++) { setBlock(map, EX - 3, y, z, COLORS.DARK); setBlock(map, EX + 3, y, z, COLORS.DARK); }
            const HY = EY + 8, HZ = EZ + 1;
            generateSphere(map, EX, HY, HZ, 2.0, COLORS.WHITE);
            setBlock(map, EX, HY, HZ + 2, COLORS.GOLD); setBlock(map, EX, HY - 0.5, HZ + 2, COLORS.GOLD);
            setBlock(map, EX - 1, HY + 0.5, HZ + 1, COLORS.BLACK); setBlock(map, EX + 1, HY + 0.5, HZ + 1, COLORS.BLACK);
            setBlock(map, EX - 1, EY, EZ, COLORS.TALON); setBlock(map, EX + 1, EY, EZ, COLORS.TALON);
        }
        buildMiniEagle(-10, 2, false);
        buildMiniEagle(10, -2, true);
        return Array.from(map.values());
    },

    SimpleHouse: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const BASE_Y = 1; // Start from y=1 (nad podłogą)
        const CX = 0, CZ = 0;
        
        // Podstawa domu (fundament) - większy i bardziej widoczny
        for (let x = -5; x <= 5; x++) {
            for (let z = -5; z <= 5; z++) {
                setBlock(map, x, BASE_Y, z, COLORS.DARK);
            }
        }
        
        // Ściany - mniejszy dom, bardziej widoczny
        for (let y = 1; y <= 6; y++) {
            // Przednia ściana (z otworem na drzwi)
            for (let x = -5; x <= 5; x++) {
                if (!(x >= -1 && x <= 1 && y <= 3)) { // Otwór na drzwi
                    setBlock(map, x, BASE_Y + y, 5, COLORS.LIGHT);
                }
            }
            // Tylna ściana
            for (let x = -5; x <= 5; x++) {
                setBlock(map, x, BASE_Y + y, -5, COLORS.LIGHT);
            }
            // Lewa ściana
            for (let z = -4; z <= 4; z++) {
                setBlock(map, -5, BASE_Y + y, z, COLORS.LIGHT);
            }
            // Prawa ściana
            for (let z = -4; z <= 4; z++) {
                setBlock(map, 5, BASE_Y + y, z, COLORS.LIGHT);
            }
        }
        
        // Okna
        for (let y = 3; y <= 4; y++) {
            // Okno z lewej
            setBlock(map, -5, BASE_Y + y, -2, COLORS.WHITE);
            setBlock(map, -5, BASE_Y + y, 0, COLORS.WHITE);
            setBlock(map, -5, BASE_Y + y, 2, COLORS.WHITE);
            // Okno z prawej
            setBlock(map, 5, BASE_Y + y, -2, COLORS.WHITE);
            setBlock(map, 5, BASE_Y + y, 0, COLORS.WHITE);
            setBlock(map, 5, BASE_Y + y, 2, COLORS.WHITE);
        }
        
        // Dach (trójkątny) - prostszy
        for (let y = 0; y < 3; y++) {
            const width = 5 - y;
            for (let x = -width; x <= width; x++) {
                for (let z = -width; z <= width; z++) {
                    if (Math.abs(x) + Math.abs(z) <= width) {
                        setBlock(map, x, BASE_Y + 7 + y, z, COLORS.DARK);
                    }
                }
            }
        }
        
        // Komin
        for (let y = 0; y < 3; y++) {
            setBlock(map, 2, BASE_Y + 7 + y, 2, COLORS.DARK);
            setBlock(map, 3, BASE_Y + 7 + y, 2, COLORS.DARK);
            setBlock(map, 2, BASE_Y + 7 + y, 3, COLORS.DARK);
            setBlock(map, 3, BASE_Y + 7 + y, 3, COLORS.DARK);
        }
        
        // Drzwi
        for (let y = 1; y <= 3; y++) {
            setBlock(map, -1, BASE_Y + y, 5, COLORS.WOOD);
            setBlock(map, 0, BASE_Y + y, 5, COLORS.WOOD);
            setBlock(map, 1, BASE_Y + y, 5, COLORS.WOOD);
        }
        
        return Array.from(map.values());
    },

    SimpleCube: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const BASE_Y = 0; // Start from y=0
        const size = 8;
        const halfSize = size / 2;
        
        // Prosty sześcian
        for (let x = -halfSize; x < halfSize; x++) {
            for (let y = 0; y < size; y++) {
                for (let z = -halfSize; z < halfSize; z++) {
                    // Kolor gradientowy
                    const colorIntensity = Math.floor((y / size) * 255);
                    const color = (colorIntensity << 16) | (colorIntensity << 8) | colorIntensity;
                    setBlock(map, x, BASE_Y + y, z, color || COLORS.LIGHT);
                }
            }
        }
        
        return Array.from(map.values());
    },

    Pyramid: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const BASE_Y = 0;
        const size = 10;
        
        // Piramida schodkowa
        for (let level = 0; level < size; level++) {
            const width = size - level;
            const y = BASE_Y + level;
            const color = level % 2 === 0 ? COLORS.DARK : COLORS.LIGHT;
            
            for (let x = -width; x < width; x++) {
                for (let z = -width; z < width; z++) {
                    if (Math.abs(x) < width && Math.abs(z) < width) {
                        setBlock(map, x, y, z, color);
                    }
                }
            }
        }
        
        return Array.from(map.values());
    },

    Tree: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const BASE_Y = 0;
        const TRUNK_HEIGHT = 6;
        const TRUNK_X = 0;
        const TRUNK_Z = 0;
        
        // Pień
        for (let y = 0; y < TRUNK_HEIGHT; y++) {
            setBlock(map, TRUNK_X, BASE_Y + y, TRUNK_Z, COLORS.WOOD);
            setBlock(map, TRUNK_X + 1, BASE_Y + y, TRUNK_Z, COLORS.WOOD);
            setBlock(map, TRUNK_X, BASE_Y + y, TRUNK_Z + 1, COLORS.WOOD);
            setBlock(map, TRUNK_X + 1, BASE_Y + y, TRUNK_Z + 1, COLORS.WOOD);
        }
        
        // Korona drzewa (kulista)
        const crownY = BASE_Y + TRUNK_HEIGHT;
        const crownRadius = 4;
        for (let x = -crownRadius; x <= crownRadius; x++) {
            for (let y = 0; y <= crownRadius * 1.5; y++) {
                for (let z = -crownRadius; z <= crownRadius; z++) {
                    const dist = Math.sqrt(x*x + (y/1.5)*(y/1.5) + z*z);
                    if (dist <= crownRadius && dist > crownRadius - 1) {
                        setBlock(map, TRUNK_X + x, crownY + y, TRUNK_Z + z, COLORS.GREEN);
                    }
                }
            }
        }
        
        return Array.from(map.values());
    },

    Tower: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const BASE_Y = 0;
        const TOWER_SIZE = 5;
        const TOWER_HEIGHT = 12;
        
        // Podstawa wieży
        for (let x = -TOWER_SIZE; x <= TOWER_SIZE; x++) {
            for (let z = -TOWER_SIZE; z <= TOWER_SIZE; z++) {
                setBlock(map, x, BASE_Y, z, COLORS.DARK);
            }
        }
        
        // Ściany wieży
        for (let y = 1; y < TOWER_HEIGHT; y++) {
            for (let x = -TOWER_SIZE; x <= TOWER_SIZE; x++) {
                setBlock(map, x, BASE_Y + y, -TOWER_SIZE, COLORS.LIGHT);
                setBlock(map, x, BASE_Y + y, TOWER_SIZE, COLORS.LIGHT);
            }
            for (let z = -TOWER_SIZE + 1; z < TOWER_SIZE; z++) {
                setBlock(map, -TOWER_SIZE, BASE_Y + y, z, COLORS.LIGHT);
                setBlock(map, TOWER_SIZE, BASE_Y + y, z, COLORS.LIGHT);
            }
        }
        
        // Dach wieży (spiczasty)
        for (let level = 0; level < 4; level++) {
            const width = TOWER_SIZE - level;
            const y = BASE_Y + TOWER_HEIGHT + level;
            for (let x = -width; x <= width; x++) {
                for (let z = -width; z <= width; z++) {
                    if (Math.abs(x) <= width && Math.abs(z) <= width) {
                        setBlock(map, x, y, z, COLORS.DARK);
                    }
                }
            }
        }
        
        return Array.from(map.values());
    },

    SimpleCar: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const BASE_Y = 0;
        const CAR_LENGTH = 8;
        const CAR_WIDTH = 4;
        const CAR_HEIGHT = 3;
        
        // Podwozie
        for (let x = -CAR_LENGTH/2; x < CAR_LENGTH/2; x++) {
            for (let z = -CAR_WIDTH/2; z < CAR_WIDTH/2; z++) {
                setBlock(map, x, BASE_Y, z, COLORS.DARK);
            }
        }
        
        // Karoseria
        for (let x = -CAR_LENGTH/2 + 1; x < CAR_LENGTH/2 - 1; x++) {
            for (let z = -CAR_WIDTH/2 + 1; z < CAR_WIDTH/2 - 1; z++) {
                setBlock(map, x, BASE_Y + 1, z, COLORS.LIGHT);
                setBlock(map, x, BASE_Y + 2, z, COLORS.LIGHT);
            }
        }
        
        // Szyba przednia
        for (let z = -1; z <= 1; z++) {
            setBlock(map, CAR_LENGTH/2 - 2, BASE_Y + 1, z, COLORS.WHITE);
        }
        
        // Koła
        const wheelY = BASE_Y;
        const wheelPositions = [
            [-CAR_LENGTH/2 + 1, -CAR_WIDTH/2 - 1],
            [-CAR_LENGTH/2 + 1, CAR_WIDTH/2 + 1],
            [CAR_LENGTH/2 - 1, -CAR_WIDTH/2 - 1],
            [CAR_LENGTH/2 - 1, CAR_WIDTH/2 + 1]
        ];
        
        wheelPositions.forEach(([x, z]) => {
            for (let dx = -1; dx <= 1; dx++) {
                for (let dz = -1; dz <= 1; dz++) {
                    if (dx*dx + dz*dz <= 1) {
                        setBlock(map, x + dx, wheelY, z + dz, COLORS.BLACK);
                    }
                }
            }
        });
        
        return Array.from(map.values());
    },

    Bridge: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const BASE_Y = 0;
        const BRIDGE_LENGTH = 12;
        const BRIDGE_WIDTH = 4;
        
        // Most
        for (let x = -BRIDGE_LENGTH/2; x < BRIDGE_LENGTH/2; x++) {
            for (let z = -BRIDGE_WIDTH/2; z < BRIDGE_WIDTH/2; z++) {
                setBlock(map, x, BASE_Y, z, COLORS.DARK);
                setBlock(map, x, BASE_Y + 1, z, COLORS.LIGHT);
            }
        }
        
        // Podpory mostu
        const supportPositions = [-BRIDGE_LENGTH/2 + 2, 0, BRIDGE_LENGTH/2 - 2];
        supportPositions.forEach(x => {
            for (let y = BASE_Y - 3; y < BASE_Y; y++) {
                for (let z = -BRIDGE_WIDTH/2 - 1; z <= BRIDGE_WIDTH/2 + 1; z++) {
                    setBlock(map, x, y, z, COLORS.DARK);
                }
            }
        });
        
        // Barierki
        for (let x = -BRIDGE_LENGTH/2; x < BRIDGE_LENGTH/2; x++) {
            setBlock(map, x, BASE_Y + 2, -BRIDGE_WIDTH/2, COLORS.WOOD);
            setBlock(map, x, BASE_Y + 2, BRIDGE_WIDTH/2, COLORS.WOOD);
        }
        
        return Array.from(map.values());
    },

    Robot: (): VoxelData[] => {
        const map = new Map<string, VoxelData>();
        const BASE_Y = 0;
        
        // Nogi
        setBlock(map, -2, BASE_Y, -1, COLORS.DARK);
        setBlock(map, -2, BASE_Y + 1, -1, COLORS.DARK);
        setBlock(map, 2, BASE_Y, -1, COLORS.DARK);
        setBlock(map, 2, BASE_Y + 1, -1, COLORS.DARK);
        setBlock(map, -2, BASE_Y, 1, COLORS.DARK);
        setBlock(map, -2, BASE_Y + 1, 1, COLORS.DARK);
        setBlock(map, 2, BASE_Y, 1, COLORS.DARK);
        setBlock(map, 2, BASE_Y + 1, 1, COLORS.DARK);
        
        // Tułów
        for (let x = -2; x <= 2; x++) {
            for (let z = -1; z <= 1; z++) {
                for (let y = 2; y <= 5; y++) {
                    setBlock(map, x, BASE_Y + y, z, COLORS.LIGHT);
                }
            }
        }
        
        // Głowa
        for (let x = -1; x <= 1; x++) {
            for (let z = -1; z <= 1; z++) {
                for (let y = 6; y <= 8; y++) {
                    setBlock(map, x, BASE_Y + y, z, COLORS.WHITE);
                }
            }
        }
        
        // Oczy
        setBlock(map, -1, BASE_Y + 7, 1, COLORS.BLACK);
        setBlock(map, 1, BASE_Y + 7, 1, COLORS.BLACK);
        
        // Ręce
        for (let y = 3; y <= 4; y++) {
            setBlock(map, -3, BASE_Y + y, 0, COLORS.DARK);
            setBlock(map, 3, BASE_Y + y, 0, COLORS.DARK);
        }
        
        return Array.from(map.values());
    }
};
