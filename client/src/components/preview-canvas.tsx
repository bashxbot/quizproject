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

    const customCodeStyle = {
      ...codeStyle,
      'pre[class*="language-"]': {
        ...codeStyle['pre[class*="language-"]'],
        background: 'transparent',
        margin: 0,
        padding: 0,
        fontSize: aspectRatio === '16:9' ? '16px' : '14px',
        lineHeight: '1.5',
        fontFamily: template.fontStyle === 'monospace' 
          ? '"JetBrains Mono", monospace' 
          : '"JetBrains Mono", monospace',
      },
      'code[class*="language-"]': {
        ...codeStyle['code[class*="language-"]'],
        background: 'transparent',
        fontFamily: template.fontStyle === 'monospace' 
          ? '"JetBrains Mono", monospace' 
          : '"JetBrains Mono", monospace',
      },
    };

    const glassStyles = template.glassEffect ? {
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
    } : {};

    const neonStyles = template.neonGlow ? {
      boxShadow: `0 0 20px ${template.codeBorder}40, 0 0 40px ${template.codeBorder}20`,
      textShadow: `0 0 10px ${template.titleColor}80`,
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
        <div className="absolute inset-0 flex flex-col p-8 lg:p-12">
          <div className="absolute right-6 top-6 h-12 w-12 lg:right-10 lg:top-10 lg:h-16 lg:w-16">
            <img
              src={selectedLanguage.icon}
              alt={selectedLanguage.name}
              className="h-full w-full object-contain drop-shadow-lg"
              crossOrigin="anonymous"
            />
          </div>

          <div 
            className="mb-6 pr-16 lg:mb-8 lg:pr-20"
            style={{ ...neonStyles }}
          >
            <h2
              className="text-2xl font-bold tracking-tight lg:text-4xl"
              style={{ 
                color: template.titleColor,
                textShadow: template.neonGlow ? `0 0 20px ${template.titleColor}60` : undefined,
              }}
            >
              {title || 'WHAT IS THE OUTPUT?'}
            </h2>
          </div>

          <div
            className="mb-6 flex-shrink-0 overflow-hidden rounded-lg border-2 p-4 lg:mb-8 lg:p-6"
            style={{
              background: template.codeBackground,
              borderColor: template.codeBorder,
              color: template.codeTextColor,
              ...glassStyles,
              ...(template.neonGlow ? { 
                boxShadow: `0 0 20px ${template.codeBorder}30, inset 0 0 30px ${template.codeBorder}10` 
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
                  fontFamily: '"JetBrains Mono", monospace',
                }
              }}
            >
              {code || '// Your code here'}
            </SyntaxHighlighter>
          </div>

          <div className="flex-1 space-y-3 lg:space-y-4">
            {options.map((option) => (
              <div
                key={option.id}
                className="flex items-center gap-3 lg:gap-4"
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold lg:h-10 lg:w-10 lg:text-base"
                  style={{
                    background: template.glassEffect 
                      ? 'rgba(255, 255, 255, 0.15)' 
                      : `${template.optionLetterColor}20`,
                    color: template.optionLetterColor,
                    border: `2px solid ${template.optionLetterColor}40`,
                    ...(template.neonGlow ? { 
                      boxShadow: `0 0 10px ${template.optionLetterColor}40` 
                    } : {}),
                  }}
                >
                  {option.letter}
                </span>
                <span
                  className="text-base font-medium lg:text-xl"
                  style={{ color: template.optionColor }}
                >
                  {option.value || `Option ${option.letter}`}
                </span>
              </div>
            ))}
          </div>

          {showHandle && handle && (
            <div
              className="mt-auto pt-6 text-right"
              style={{ color: template.handleColor }}
            >
              <span className="text-sm font-medium opacity-80 lg:text-base">
                {handle}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }
);

PreviewCanvas.displayName = 'PreviewCanvas';
