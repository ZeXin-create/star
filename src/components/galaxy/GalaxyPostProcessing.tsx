"use client";

import {
  EffectComposer,
  DepthOfField,
  BrightnessContrast,
  HueSaturation,
  Vignette,
  ToneMapping,
} from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import {
  GALAXY_COLOR_GRADE,
  GALAXY_DOF,
  GALAXY_TONE_MAPPING,
} from "@/lib/galaxy-atmosphere-config";

/** Color grade stack without LUT (broken 2D LUT caused full-screen green). */
function ColorGradeStack() {
  return (
    <>
      <ToneMapping
        mode={ToneMappingMode.ACES_FILMIC}
        exposure={GALAXY_TONE_MAPPING.exposure}
      />
      <BrightnessContrast
        brightness={GALAXY_COLOR_GRADE.brightness}
        contrast={GALAXY_COLOR_GRADE.contrast}
      />
      <HueSaturation
        hue={GALAXY_COLOR_GRADE.warmTint}
        saturation={GALAXY_COLOR_GRADE.saturation}
      />
      <Vignette
        offset={GALAXY_COLOR_GRADE.vignetteOffset}
        darkness={GALAXY_COLOR_GRADE.vignetteDarkness}
      />
    </>
  );
}

interface GalaxyPostProcessingProps {
  enableDof: boolean;
}

export default function GalaxyPostProcessing({ enableDof }: GalaxyPostProcessingProps) {
  if (enableDof) {
    return (
      <EffectComposer multisampling={4}>
        <DepthOfField
          focusDistance={GALAXY_DOF.focusDistance}
          focalLength={GALAXY_DOF.focalLength}
          bokehScale={GALAXY_DOF.bokehScale}
        />
        <ColorGradeStack />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={2}>
      <ColorGradeStack />
    </EffectComposer>
  );
}
