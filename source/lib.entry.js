import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
window.PANTAL_LIB = {
  RAPIER,
  THREE: {
    Vector2:THREE.Vector2,Vector3:THREE.Vector3,Vector4:THREE.Vector4,Quaternion:THREE.Quaternion,Matrix3:THREE.Matrix3,Matrix4:THREE.Matrix4,Euler:THREE.Euler,Color:THREE.Color,
    Scene:THREE.Scene,Group:THREE.Group,Object3D:THREE.Object3D,Mesh:THREE.Mesh,InstancedMesh:THREE.InstancedMesh,PerspectiveCamera:THREE.PerspectiveCamera,OrthographicCamera:THREE.OrthographicCamera,
    BufferGeometry:THREE.BufferGeometry,BufferAttribute:THREE.BufferAttribute,InstancedBufferGeometry:THREE.InstancedBufferGeometry,InstancedBufferAttribute:THREE.InstancedBufferAttribute,
    BoxGeometry:THREE.BoxGeometry,CylinderGeometry:THREE.CylinderGeometry,ConeGeometry:THREE.ConeGeometry,SphereGeometry:THREE.SphereGeometry,TorusGeometry:THREE.TorusGeometry,LatheGeometry:THREE.LatheGeometry,TubeGeometry:THREE.TubeGeometry,ExtrudeGeometry:THREE.ExtrudeGeometry,PlaneGeometry:THREE.PlaneGeometry,CircleGeometry:THREE.CircleGeometry,RingGeometry:THREE.RingGeometry,
    Shape:THREE.Shape,Path:THREE.Path,CatmullRomCurve3:THREE.CatmullRomCurve3,Curve:THREE.Curve,
    MeshStandardMaterial:THREE.MeshStandardMaterial,MeshBasicMaterial:THREE.MeshBasicMaterial,ShaderMaterial:THREE.ShaderMaterial,RawShaderMaterial:THREE.RawShaderMaterial,
    WebGLRenderer:THREE.WebGLRenderer,WebGLRenderTarget:THREE.WebGLRenderTarget,PMREMGenerator:THREE.PMREMGenerator,DataTexture:THREE.DataTexture,Data3DTexture:THREE.Data3DTexture,DepthTexture:THREE.DepthTexture,UnsignedIntType:THREE.UnsignedIntType,FogExp2:THREE.FogExp2,ShaderChunk:THREE.ShaderChunk,
    DirectionalLight:THREE.DirectionalLight,HemisphereLight:THREE.HemisphereLight,PointLight:THREE.PointLight,
    HalfFloatType:THREE.HalfFloatType,UnsignedByteType:THREE.UnsignedByteType,RGBAFormat:THREE.RGBAFormat,RepeatWrapping:THREE.RepeatWrapping,ClampToEdgeWrapping:THREE.ClampToEdgeWrapping,LinearFilter:THREE.LinearFilter,LinearMipmapLinearFilter:THREE.LinearMipmapLinearFilter,NearestFilter:THREE.NearestFilter,
    AdditiveBlending:THREE.AdditiveBlending,NormalBlending:THREE.NormalBlending,CustomBlending:THREE.CustomBlending,OneFactor:THREE.OneFactor,OneMinusSrcAlphaFactor:THREE.OneMinusSrcAlphaFactor,NoBlending:THREE.NoBlending,
    DoubleSide:THREE.DoubleSide,BackSide:THREE.BackSide,FrontSide:THREE.FrontSide,PCFSoftShadowMap:THREE.PCFSoftShadowMap,PCFShadowMap:THREE.PCFShadowMap,NoToneMapping:THREE.NoToneMapping,LinearSRGBColorSpace:THREE.LinearSRGBColorSpace,SRGBColorSpace:THREE.SRGBColorSpace,DynamicDrawUsage:THREE.DynamicDrawUsage
  }
};
