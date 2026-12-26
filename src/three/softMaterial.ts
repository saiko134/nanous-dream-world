/**
 * SoftMaterial — the light of the whole dream world for a fraction of the work.
 *
 * It looks like MeshStandardMaterial in our soft studio light, but a phone only
 * has to do the expensive part (one sun with its shadow) per pixel. Everything
 * that changes slowly over a surface is worked out per corner of the model:
 *  - the studio around the scene, as 9 numbers fitted to the real light map,
 *  - sky and ground light, the fill and rim lights, and the lamps of a room
 *    (a scene with a single lamp, like the fridge, gets that one per pixel).
 * Polished things (gloss, metal) still reflect the real light map, with one look
 * instead of a full physical calculation.
 */
import * as THREE from 'three';

export interface SoftOpts extends THREE.MeshLambertMaterialParameters {
  /** 1 = chalk, 0 = mirror; above 0.8 the highlight is too faint to draw */
  rough?: number;
  /** 1 = metal */
  metal?: number;
  /** strength of the dreamy light along the edges */
  rim?: number;
  /** asleep in the dark until the colour reaches it (the walls and the floor of a Dream Room) */
  wake?: boolean;
}

/** where a sleeping room is awake already: one set, because only one room is played at a time (games/dreamrooms/wake.ts) */
export const WAKE = {
  /** floor, left wall and right wall in red, green and blue */
  wakeMap: { value: null as THREE.Texture | null },
  /** width, height and depth of the room */
  wakeSize: { value: new THREE.Vector3(1, 1, 1) },
  /** 1 between walls, 0 out in the open */
  wakeIn: { value: 1 },
  /** the whole room at once */
  wakeAll: { value: 1 },
  /** how much the edge of the light shimmers */
  wakeFront: { value: 0 },
  /** the light that Dudley carries with him: where, and how far it reaches */
  wakeCat: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** the colour of the moonlight */
  wakeNight: { value: new THREE.Vector3(0.2, 0.15, 0.5) },
};

const VERTEX = /* glsl */ `
#ifdef SOFT_WAKE
  varying vec3 vWakeAt;
#endif
centroid varying vec3 vSoftN;
centroid varying vec3 vSoftV;
centroid varying vec3 vSoftLight;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <shadowmap_pars_vertex>
#ifdef USE_ENVMAP
  uniform float envMapIntensity;
#endif
#if NUM_HEMI_LIGHTS > 0
  struct HemisphereLight { vec3 direction; vec3 skyColor; vec3 groundColor; };
  uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
#endif
#if NUM_DIR_LIGHTS > 1
  struct DirectionalLight { vec3 direction; vec3 color; };
  uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
#endif
#if NUM_POINT_LIGHTS > 1
  struct PointLight { vec3 position; vec3 color; float distance; float decay; };
  uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
#endif
void main() {
  #include <uv_vertex>
  #include <color_vertex>
  #include <batching_vertex>
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  transformedNormal = normalize( transformedNormal );
  #include <shadowmap_vertex>
  #ifdef SOFT_WAKE
    vWakeAt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
  #endif
  vec3 n = transformedNormal;
  vSoftN = n;
  vSoftV = - mvPosition.xyz;
  vec3 light = vec3( 0.0 );
  #ifdef USE_ENVMAP
    vec3 w = transformNormalByInverseViewMatrix( n, viewMatrix );
    float studio = 1.0479 + 0.5578 * w.y + 0.5151 * w.z + 0.0819 * w.x + 0.0496 * w.x * w.y + 0.2797 * w.y * w.z
      + 0.0931 * ( 3.0 * w.z * w.z - 1.0 ) - 0.0912 * w.x * w.z - 0.0801 * ( w.x * w.x - w.y * w.y );
    light += studio * envMapIntensity * PI;
  #endif
  #if NUM_HEMI_LIGHTS > 0
    for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ )
      light += mix( hemisphereLights[ i ].groundColor, hemisphereLights[ i ].skyColor, 0.5 * dot( n, hemisphereLights[ i ].direction ) + 0.5 );
  #endif
  #if NUM_DIR_LIGHTS > 1
    for ( int i = 1; i < NUM_DIR_LIGHTS; i ++ )
      light += directionalLights[ i ].color * max( 0.0, dot( n, directionalLights[ i ].direction ) );
  #endif
  #if NUM_POINT_LIGHTS > 1
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      vec3 to = pointLights[ i ].position - mvPosition.xyz;
      float d = max( length( to ), 0.05 );
      float reach = pointLights[ i ].distance > 0.0 ? pow2( saturate( 1.0 - pow4( d / pointLights[ i ].distance ) ) ) : 1.0;
      light += pointLights[ i ].color * max( 0.0, dot( n, to / d ) ) * reach / max( pow( d, pointLights[ i ].decay ), 0.01 );
    }
  #endif
  vSoftLight = light * RECIPROCAL_PI;
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
centroid varying vec3 vSoftN;
centroid varying vec3 vSoftV;
centroid varying vec3 vSoftLight;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <emissivemap_pars_fragment>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#if SOFT_SHINE == 2
  #include <envmap_common_pars_fragment>
#endif
#ifdef SOFT_WAKE
  varying vec3 vWakeAt;
  uniform sampler2D wakeMap;
  uniform vec3 wakeSize;
  uniform float wakeIn;
  uniform float wakeAll;
  uniform float wakeFront;
  uniform vec3 wakeNight;
  uniform vec4 wakeCat;
  vec3 dreaming( const in vec3 c ) {
    vec3 at = vWakeAt / wakeSize;
    float left = wakeIn * step( vWakeAt.x, 0.14 ) * step( 0.03, vWakeAt.y );
    float right = wakeIn * step( vWakeAt.z, 0.14 ) * step( 0.03, vWakeAt.y ) * ( 1.0 - left );
    vec2 spot = left > 0.5 ? at.zy : right > 0.5 ? at.xy : at.xz;
    vec3 map = texture2D( wakeMap, clamp( spot, 0.007, 0.993 ) ).rgb;
    float awake = max( wakeAll, left > 0.5 ? map.g : right > 0.5 ? map.b : map.r );
    awake = max( awake, smoothstep( wakeCat.w, wakeCat.w * 0.62, distance( vWakeAt, wakeCat.xyz ) ) );
    // asleep: moonlight, with only a memory of the colours
    vec3 night = mix( vec3( dot( c, vec3( 0.3, 0.55, 0.15 ) ) ), c, 0.3 ) * wakeNight + wakeNight * 0.07;
    float edge = awake * ( 1.0 - awake ) * 4.0;
    return mix( night, c, awake ) + vec3( 1.0, 0.56, 0.3 ) * edge * edge * ( 0.07 + wakeFront * 0.34 );
  }
#endif
#if SOFT_SHINE > 0
  // how much of a light is mirrored towards the eye by a slightly rough surface
  float mirrored( const in vec3 n, const in vec3 v, const in vec3 l, const in float nv ) {
    float nh = saturate( dot( n, normalize( l + v ) ) );
    float d = nh * nh * ( SOFT_A2 - 1.0 ) + 1.0;
    return SOFT_A2 / ( PI * d * d ) * 0.25 / max( nv, 0.2 );
  }
#endif
void main() {
  vec4 diffuseColor = vec4( diffuse, opacity );
  vec3 totalEmissiveRadiance = emissive;
  #include <map_fragment>
  #include <color_fragment>
  #include <emissivemap_fragment>
  vec3 n = normalize( vSoftN );
  #ifdef DOUBLE_SIDED
    n *= gl_FrontFacing ? 1.0 : - 1.0;
  #endif
  vec3 v = normalize( vSoftV );
  float nv = saturate( abs( dot( n, v ) ) );
  vec3 light = vSoftLight;
  vec3 shine = vec3( 0.0 );
  #if NUM_DIR_LIGHTS > 0
    vec3 sunDir = directionalLights[ 0 ].direction;
    float sun = saturate( dot( n, sunDir ) );
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      if ( receiveShadow && sun > 0.0 ) {
        DirectionalLightShadow s = directionalLightShadows[ 0 ];
        sun *= getShadow( directionalShadowMap[ 0 ], s.shadowMapSize, s.shadowIntensity, s.shadowBias, s.shadowRadius, vDirectionalShadowCoord[ 0 ] );
      }
    #endif
    light += directionalLights[ 0 ].color * sun * RECIPROCAL_PI;
    #if SOFT_SHINE > 0
      shine += directionalLights[ 0 ].color * step( 0.0, dot( n, sunDir ) ) * min( 1.0, sun * 4.0 ) * mirrored( n, v, sunDir, nv );
    #endif
    #if SOFT_SHINE == 2 && NUM_DIR_LIGHTS > 1
      for ( int i = 1; i < NUM_DIR_LIGHTS; i ++ )
        shine += directionalLights[ i ].color * saturate( dot( n, directionalLights[ i ].direction ) * 4.0 ) * mirrored( n, v, directionalLights[ i ].direction, nv );
    #endif
  #endif
  #if NUM_POINT_LIGHTS == 1
    vec3 to = pointLights[ 0 ].position + vSoftV;
    float away = length( to );
    vec3 lamp = pointLights[ 0 ].color * getDistanceAttenuation( away, pointLights[ 0 ].distance, pointLights[ 0 ].decay );
    float facing = saturate( dot( n, to / away ) );
    light += lamp * facing * RECIPROCAL_PI;
    #if SOFT_SHINE == 2
      shine += lamp * min( 1.0, facing * 4.0 ) * mirrored( n, v, to / away, nv );
    #endif
  #endif
  vec3 base = diffuseColor.rgb;
  #if SOFT_SHINE == 2
    // Karis' approximation of how much of the surroundings a rough surface mirrors
    vec4 q = SOFT_ROUGH * vec4( - 1.0, - 0.0275, - 0.572, 0.022 ) + vec4( 1.0, 0.0425, 1.04, - 0.04 );
    float a004 = min( q.x * q.x, exp2( - 9.28 * nv ) ) * q.x + q.y;
    vec2 ab = vec2( - 1.04, 1.04 ) * a004 + q.zw;
    vec3 f0 = mix( vec3( 0.04 ), base, SOFT_METAL );
    vec3 r = transformDirectionByInverseViewMatrix( reflect( - v, n ), viewMatrix );
    vec3 around = vec3( 0.0 );
    #ifdef USE_ENVMAP
      around += textureLod( envMap, r, ENVMAP_MAX_LOD * SOFT_ROUGH * ( 2.0 - SOFT_ROUGH ) ).rgb * envMapIntensity;
    #endif
    #if NUM_HEMI_LIGHTS > 0
      around += mix( hemisphereLights[ 0 ].groundColor, hemisphereLights[ 0 ].skyColor, smoothstep( - 0.25, 0.25, r.y ) ) * RECIPROCAL_PI;
    #endif
    vec3 mirror = ( f0 * ab.x + ab.y ) * ( 1.0 + 0.07 * SOFT_METAL );
    vec3 col = base * ( 1.0 - SOFT_METAL ) * light * ( 1.0 - ( 0.04 * ab.x + ab.y ) ) + around * mirror + shine * f0 * ( 1.0 + 0.15 * SOFT_METAL );
  #else
    // chalky surfaces only give back a breath of white
    vec3 col = base * light * 0.965 + vSoftLight * 0.026 + shine * 0.04;
  #endif
  float edge = 1.0 - nv;
  col += totalEmissiveRadiance + vec3( 1.0, 0.768, 0.887 ) * edge * edge * edge * SOFT_RIM;
  #ifdef SOFT_WAKE
    col = dreaming( col );
  #endif
  gl_FragColor = vec4( col, diffuseColor.a );
  #include <opaque_fragment_soft>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class SoftMaterial extends THREE.MeshLambertMaterial {
  rough = 1;
  metal = 0;
  rim = 0;
  wake = false;

  constructor(o: SoftOpts = {}) {
    super();
    const { rough, metal, rim, wake, ...rest } = o;
    this.rough = rough ?? 1;
    this.metal = metal ?? 0;
    this.rim = rim ?? 0;
    this.wake = !!wake;
    this.setValues(rest);
  }

  private get shine() {
    return this.rough > 0.8 ? 0 : this.rough > 0.4 ? 1 : 2;
  }

  copy(source: this): this {
    super.copy(source);
    this.rough = source.rough;
    this.metal = source.metal;
    this.rim = source.rim;
    this.wake = source.wake;
    return this;
  }

  customProgramCacheKey(): string {
    return `soft${this.shine}:${this.shine ? this.rough : 1}:${this.metal}:${this.rim}${this.wake ? ':wake' : ''}`;
  }

  onBeforeCompile(shader: THREE.WebGLProgramParametersWithUniforms): void {
    const f = (x: number) => x.toFixed(5);
    const head = [
      `#define SOFT_SHINE ${this.shine}`,
      `#define SOFT_ROUGH ${f(this.rough)}`,
      `#define SOFT_A2 ${f(this.rough ** 4)}`,
      `#define SOFT_METAL ${f(this.metal)}`,
      `#define SOFT_RIM ${f(this.rim)}`,
      ...(this.wake ? ['#define SOFT_WAKE'] : []),
    ].join('\n');
    if (this.wake) Object.assign(shader.uniforms, WAKE);
    shader.vertexShader = this.wake ? `#define SOFT_WAKE\n${VERTEX}` : VERTEX;
    shader.fragmentShader = `${head}\n${FRAGMENT.replace('#include <opaque_fragment_soft>', this.transparent ? '' : 'gl_FragColor.a = 1.0;')}`;
  }
}
