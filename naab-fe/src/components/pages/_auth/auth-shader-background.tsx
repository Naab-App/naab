import { useAuthShaderBackground } from '@/hooks/pages/_auth/auth-shader-background';
import { cn } from '@/utils/common/cn';

export function AuthShaderBackground() {
  const authShaderBackground = useAuthShaderBackground();

  if (!authShaderBackground.imageSrc) {
    return null;
  }

  const backgroundStyle = {
    backgroundImage: `url("${authShaderBackground.imageSrc}")`
  };
  const shaderLayerClassName =
    'absolute inset-0 bg-cover bg-center bg-no-repeat';

  return (
    <div
      className="absolute inset-0 z-0 pointer-events-none transition-opacity duration-1000 ease-out"
      style={{ opacity: authShaderBackground.isVisible ? 1 : 0 }}
    >
      <div className={shaderLayerClassName} style={backgroundStyle} />
      <div className={shaderLayerClassName} style={backgroundStyle} />
      <div
        className={cn(shaderLayerClassName, 'scale-y-[-1] opacity-60')}
        style={backgroundStyle}
      />
    </div>
  );
}
