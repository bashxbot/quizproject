import { forwardRef } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useQuizStore } from '@/lib/store';
import { getTemplate } from '@/lib/templates';
import { ASPECT_RATIOS } from '@/lib/types';

interface PreviewCanvasProps {
  scale?: number;
}

export const PreviewCanvas = forwardRef<HTMLDivElement, PreviewCanvasProps>(
  ({ scale = 1 }, ref) => {
    const {
      title,
      code,
      options,
      handle,
      showHandle,
      selectedLanguage,
      selectedTemplate,
      aspectRatio,
    } = useQuizStore();

    const template = getTemplate(selectedTemplate);
    const ratio = ASPECT_RATIOS.find(r => r.value === aspectRatio) || ASPECT_RATIOS[0];

    const isLightTemplate = ['minimal-light'].includes(template.id);
    const codeStyle = isLightTemplate ? vs : vscDarkPlus;

    const isPortrait = aspectRatio === '4:5';
    const isLandscape = aspectRatio === '16:9';
    const isSquare = aspectRatio === '1:1';

    const titleSize = isLandscape ? 'text-4xl' : isPortrait ? 'text-3xl' : 'text-3xl';
    const codeSize = isLandscape ? '18px' : isPortrait ? '16px' : '15px';
    const optionTextSize = isLandscape ? 'text-2xl' : isPortrait ? 'text-xl' : 'text-lg';
    const logoSize = isLandscape ? 'h-20 w-20' : isPortrait ? 'h-16 w-16' : 'h-14 w-14';
    const padding = isLandscape ? 'p-12' : isPortrait ? 'p-8' : 'p-6';

    const customCodeStyle = {
      ...codeStyle,
      'pre[class*="language-"]': {
        ...codeStyle['pre[class*="language-"]'],
        background: 'transparent',
        margin: 0,
        padding: 0,
        fontSize: codeSize,
        lineHeight: '1.6',
        fontFamily: '"JetBrains Mono", "Fira Code", monospace',
      },
      'code[class*="language-"]': {
        ...codeStyle['code[class*="language-"]'],
        background: 'transparent',
        fontFamily: '"JetBrains Mono", "Fira Code", monospace',
      },
    };

    const glassStyles = template.glassEffect ? {
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    } : {};

    const neonStyles = template.neonGlow ? {
      textShadow: `0 0 20px ${template.titleColor}60, 0 0 40px ${template.titleColor}30`,
    } : {};

    return (
      <div
        ref={ref}
        className="relative overflow-hidden"
        style={{
          width: ratio.width,
          height: ratio.height,
          background: template.background,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          fontFamily: template.fontStyle === 'monospace' 
            ? '"JetBrains Mono", monospace' 
            : '"Inter", sans-serif',
        }}
        data-testid="preview-canvas"
      >
        <div className={`absolute inset-0 flex flex-col ${padding}`}>
          <div 
            className="mb-6 text-center"
            style={{ ...neonStyles }}
          >
            <h2
              className={`${titleSize} font-extrabold tracking-tight leading-tight`}
              style={{ 
                color: template.titleColor,
                textShadow: template.neonGlow ? `0 0 30px ${template.titleColor}50` : undefined,
              }}
            >
              {title || 'WHAT IS THE OUTPUT?'}
            </h2>
          </div>

          <div
            className="mb-6 flex-shrink-0 overflow-hidden rounded-lg border-l-4 px-5 py-4"
            style={{
              background: template.codeBackground,
              borderLeftColor: template.codeBorder,
              color: template.codeTextColor,
              ...glassStyles,
              ...(template.neonGlow ? { 
                boxShadow: `0 0 20px ${template.codeBorder}20` 
              } : {}),
            }}
          >
            <SyntaxHighlighter
              language={selectedLanguage.code}
              style={customCodeStyle as any}
              showLineNumbers={false}
              wrapLines={true}
              customStyle={{
                background: 'transparent',
                margin: 0,
                padding: 0,
                overflow: 'visible',
              }}
              codeTagProps={{
                style: {
                  color: template.codeTextColor,
                  fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                }
              }}
            >
              {code || '// Your code here'}
            </SyntaxHighlighter>
          </div>

          <div className="flex-1 space-y-2">
            {options.map((option) => (
              <div
                key={option.id}
                className="flex items-baseline gap-1"
              >
                <span
                  className={`${optionTextSize} font-bold`}
                  style={{
                    color: template.optionLetterColor,
                    ...(template.neonGlow ? { 
                      textShadow: `0 0 10px ${template.optionLetterColor}50` 
                    } : {}),
                  }}
                >
                  {option.letter}.
                </span>
                <span
                  className={`${optionTextSize} font-medium`}
                  style={{ color: template.optionColor }}
                >
                  {option.value || `Option ${option.letter}`}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-auto flex items-end justify-between pt-4">
            {showHandle && handle ? (
              <div style={{ color: template.handleColor }}>
                <span className="text-base font-medium opacity-90">
                  {handle}
                </span>
              </div>
            ) : <div />}
            
            <div className={logoSize}>
              <img
                src={selectedLanguage.icon}
                alt={selectedLanguage.name}
                className="h-full w-full object-contain drop-shadow-lg"
                crossOrigin="anonymous"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }
);

PreviewCanvas.displayName = 'PreviewCanvas';
