/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VoxelData } from '../types';

interface VoxelizationOptions {
  resolution?: number; // Voxels per unit (default: 10)
  colorMode?: 'material' | 'texture' | 'average'; // How to extract colors
  minVoxels?: number;
  maxVoxels?: number;
}

/**
 * Voxelizes a GLB model by sampling the geometry and converting it to voxel data
 */
export class GLBVoxelizer {
  private loader: GLTFLoader;

  constructor() {
    this.loader = new GLTFLoader();
  }

  /**
   * Loads a GLB file and converts it to voxel data
   */
  async loadAndVoxelize(
    file: File | string,
    options: VoxelizationOptions = {}
  ): Promise<VoxelData[]> {
    const {
      resolution = 10,
      colorMode = 'material',
      minVoxels = 50,
      maxVoxels = 2000
    } = options;

    // Load GLB
    console.log('Ładowanie pliku GLB...');
    const gltf = await this.loadGLB(file);
    const model = gltf.scene;
    console.log('GLB załadowany, model:', model);

    // Update matrix world for proper bounding box calculation
    model.updateMatrixWorld(true);

    // Calculate bounding box
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    
    console.log('Bounding box:', box, 'size:', size, 'center:', center);
    
    if (size.x === 0 && size.y === 0 && size.z === 0) {
      throw new Error('Model ma rozmiar 0 - prawdopodobnie nie został poprawnie załadowany');
    }

    // Adjust resolution based on model size to stay within limits
    let adjustedResolution = resolution;
    const estimatedVoxels = size.x * size.y * size.z * resolution * resolution * resolution;
    
    if (estimatedVoxels > maxVoxels) {
      adjustedResolution = Math.cbrt(maxVoxels / (size.x * size.y * size.z));
    } else if (estimatedVoxels < minVoxels) {
      adjustedResolution = Math.cbrt(minVoxels / (size.x * size.y * size.z));
    }

    // Voxelize the model
    const voxels = this.voxelizeModel(model, box, adjustedResolution, colorMode);

    // Center the voxels at origin
    const centeredVoxels = voxels.map(v => ({
      ...v,
      x: v.x - center.x,
      y: v.y - center.y,
      z: v.z - center.z
    }));

    // Ensure bottom is at y=0 or slightly above
    if (centeredVoxels.length > 0) {
      const minY = Math.min(...centeredVoxels.map(v => v.y));
      const offset = -minY + 0.5; // Add small offset
      return centeredVoxels.map(v => ({
        ...v,
        y: v.y + offset
      }));
    }

    return centeredVoxels;
  }

  private async loadGLB(file: File | string): Promise<THREE.GLTF> {
    return new Promise((resolve, reject) => {
      if (typeof file === 'string') {
        // URL path
        this.loader.load(
          file,
          (gltf) => resolve(gltf),
          undefined,
          (error) => reject(error)
        );
      } else {
        // File object
        const reader = new FileReader();
        reader.onload = (e) => {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          this.loader.parse(
            arrayBuffer,
            '',
            (gltf) => resolve(gltf),
            (error) => reject(error)
          );
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      }
    });
  }

  private voxelizeModel(
    model: THREE.Object3D,
    boundingBox: THREE.Box3,
    resolution: number,
    colorMode: string
  ): VoxelData[] {
    // Collect all meshes
    const meshes: THREE.Mesh[] = [];
    model.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        meshes.push(child);
      }
    });

    if (meshes.length === 0) {
      return [];
    }

    // Use the simpler voxelization approach
    return this.simpleVoxelize(meshes, boundingBox, resolution, colorMode);
  }

  private simpleVoxelize(
    meshes: THREE.Mesh[],
    boundingBox: THREE.Box3,
    resolution: number,
    colorMode: string
  ): VoxelData[] {
    const voxels: VoxelData[] = [];
    const size = boundingBox.getSize(new THREE.Vector3());
    const maxSize = Math.max(size.x, size.y, size.z);
    const voxelSize = maxSize / resolution;
    const min = boundingBox.min;
    const max = boundingBox.max;
    
    const step = voxelSize;
    const voxelHalfSize = voxelSize / 2;
    const raycaster = new THREE.Raycaster();
    const threshold = voxelSize * 0.8; // Distance threshold for considering a point "inside"

    console.log('Voxelizacja: rozmiar', size, 'voxelSize', voxelSize, 'resolution', resolution);

    // Method 1: Sample vertices from meshes directly (faster and more accurate)
    const vertexVoxels = this.voxelizeFromVertices(meshes, voxelSize, colorMode);
    console.log('Voxele z wierzchołków:', vertexVoxels.length);

    // Method 2: Grid sampling with raycasting (backup)
    const gridVoxels: VoxelData[] = [];
    const gridStep = step;
    
    // Sample on a 3D grid (reduced sampling for performance)
    for (let x = min.x; x <= max.x; x += gridStep) {
      for (let y = min.y; y <= max.y; y += gridStep) {
        for (let z = min.z; z <= max.z; z += gridStep) {
          const point = new THREE.Vector3(x + voxelHalfSize, y + voxelHalfSize, z + voxelHalfSize);
          
          // Check if point is close to or inside any mesh
          if (this.isPointNearMesh(point, meshes, raycaster, threshold)) {
            // Find closest mesh for color extraction
            const closestMesh = this.findClosestMesh(point, meshes);
            const color = this.getColorFromMesh(point, closestMesh, colorMode);
            
            gridVoxels.push({
              x: point.x,
              y: point.y,
              z: point.z,
              color
            });
          }
        }
      }
    }
    
    console.log('Voxele z siatki:', gridVoxels.length);

    // Use vertex-based voxels if we have enough, otherwise combine both methods
    if (vertexVoxels.length >= 50) {
      return vertexVoxels;
    } else if (gridVoxels.length > 0) {
      // Combine and deduplicate
      const combined = new Map<string, VoxelData>();
      [...vertexVoxels, ...gridVoxels].forEach(v => {
        const key = `${Math.round(v.x)},${Math.round(v.y)},${Math.round(v.z)}`;
        if (!combined.has(key)) {
          combined.set(key, v);
        }
      });
      return Array.from(combined.values());
    }

    return vertexVoxels;
  }

  private voxelizeFromVertices(
    meshes: THREE.Mesh[],
    voxelSize: number,
    colorMode: string
  ): VoxelData[] {
    const voxels: VoxelData[] = [];
    const voxelMap = new Map<string, VoxelData>();

    meshes.forEach(mesh => {
      if (!mesh.geometry) return;
      
      mesh.updateMatrixWorld();
      const position = mesh.geometry.attributes.position;
      if (!position) return;

      const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      let baseColor = 0xCCCCCC;
      
      if (material instanceof THREE.MeshStandardMaterial ||
          material instanceof THREE.MeshPhongMaterial ||
          material instanceof THREE.MeshLambertMaterial ||
          material instanceof THREE.MeshBasicMaterial) {
        baseColor = material.color?.getHex() || 0xCCCCCC;
      }

      // Sample vertices
      for (let i = 0; i < position.count; i += 3) {
        const vertex = new THREE.Vector3(
          position.getX(i),
          position.getY(i),
          position.getZ(i)
        ).applyMatrix4(mesh.matrixWorld);

        // Round to voxel grid
        const voxelX = Math.round(vertex.x / voxelSize) * voxelSize;
        const voxelY = Math.round(vertex.y / voxelSize) * voxelSize;
        const voxelZ = Math.round(vertex.z / voxelSize) * voxelSize;

        const key = `${voxelX},${voxelY},${voxelZ}`;
        if (!voxelMap.has(key)) {
          voxelMap.set(key, {
            x: voxelX,
            y: voxelY,
            z: voxelZ,
            color: baseColor
          });
        }
      }

      // Also sample face centers for better coverage
      const index = mesh.geometry.index;
      if (index) {
        for (let i = 0; i < index.count; i += 3) {
          const i1 = index.getX(i);
          const i2 = index.getX(i + 1);
          const i3 = index.getX(i + 2);

          const v1 = new THREE.Vector3(
            position.getX(i1),
            position.getY(i1),
            position.getZ(i1)
          ).applyMatrix4(mesh.matrixWorld);

          const v2 = new THREE.Vector3(
            position.getX(i2),
            position.getY(i2),
            position.getZ(i2)
          ).applyMatrix4(mesh.matrixWorld);

          const v3 = new THREE.Vector3(
            position.getX(i3),
            position.getY(i3),
            position.getZ(i3)
          ).applyMatrix4(mesh.matrixWorld);

          // Face center
          const center = new THREE.Vector3()
            .add(v1)
            .add(v2)
            .add(v3)
            .divideScalar(3);

          const voxelX = Math.round(center.x / voxelSize) * voxelSize;
          const voxelY = Math.round(center.y / voxelSize) * voxelSize;
          const voxelZ = Math.round(center.z / voxelSize) * voxelSize;

          const key = `${voxelX},${voxelY},${voxelZ}`;
          if (!voxelMap.has(key)) {
            voxelMap.set(key, {
              x: voxelX,
              y: voxelY,
              z: voxelZ,
              color: baseColor
            });
          }
        }
      }
    });

    return Array.from(voxelMap.values());
  }

  private isPointNearMesh(
    point: THREE.Vector3, 
    meshes: THREE.Mesh[], 
    raycaster: THREE.Raycaster,
    threshold: number
  ): boolean {
    // Check distance to nearest vertex/face first (faster)
    let minDistance = Infinity;
    for (const mesh of meshes) {
      if (!mesh.geometry) continue;
      const position = mesh.geometry.attributes.position;
      if (!position) continue;
      
      mesh.updateMatrixWorld();
      for (let i = 0; i < Math.min(position.count, 100); i++) { // Sample first 100 vertices
        const vertex = new THREE.Vector3(
          position.getX(i),
          position.getY(i),
          position.getZ(i)
        ).applyMatrix4(mesh.matrixWorld);
        
        const distance = point.distanceTo(vertex);
        minDistance = Math.min(minDistance, distance);
      }
    }
    
    if (minDistance < threshold) {
      return true;
    }

    // Fallback: raycasting check (simpler - just one ray)
    const direction = new THREE.Vector3(1, 0, 0);
    raycaster.set(point, direction);
    let intersectionCount = 0;
    
    meshes.forEach(mesh => {
      const intersections = raycaster.intersectObject(mesh, false);
      intersectionCount += intersections.length;
    });

    // Odd number of intersections means point is inside
    return intersectionCount % 2 === 1;
  }

  private findClosestMesh(point: THREE.Vector3, meshes: THREE.Mesh[]): THREE.Mesh | null {
    let closestMesh: THREE.Mesh | null = null;
    let minDistance = Infinity;

    meshes.forEach(mesh => {
      mesh.updateMatrixWorld();
      const meshPosition = new THREE.Vector3();
      mesh.getWorldPosition(meshPosition);
      const distance = point.distanceTo(meshPosition);
      
      if (distance < minDistance) {
        minDistance = distance;
        closestMesh = mesh;
      }
    });

    return closestMesh;
  }

  private getColorAtPoint(
    point: THREE.Vector3,
    intersection: THREE.Intersection,
    colorMode: string
  ): number {
    if (intersection.object instanceof THREE.Mesh) {
      return this.getColorFromMesh(point, intersection.object, colorMode);
    }
    return 0xCCCCCC; // Default gray
  }

  private getColorFromMesh(
    point: THREE.Vector3,
    mesh: THREE.Mesh,
    colorMode: string
  ): number {
    if (!mesh.material) {
      return 0xCCCCCC;
    }

    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;

    if (colorMode === 'material' || colorMode === 'average') {
      // Extract color from material
      if (material instanceof THREE.MeshStandardMaterial ||
          material instanceof THREE.MeshPhongMaterial ||
          material instanceof THREE.MeshLambertMaterial ||
          material instanceof THREE.MeshBasicMaterial) {
        const color = material.color || new THREE.Color(0xCCCCCC);
        return color.getHex();
      }
    }

    // Default fallback
    return 0xCCCCCC;
  }
}

