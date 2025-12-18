import { forwardRef } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  vscDarkPlus,
  vs,
} from "react-syntax-highlighter/dist/esm/styles/prism";
import { useQuizStore } from "@/lib/store";
import { getTemplate } from "@/lib/templates";
import { ASPECT_RATIOS } from "@/lib/types";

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
    const ratio =
      ASPECT_RATIOS.find((r) => r.value === aspectRatio) || ASPECT_RATIOS[0];

    const isLightTemplate = ["minimal-light"].includes(template.id);
    const codeStyle = isLightTemplate ? vs : vscDarkPlus;

    const isPortrait = aspectRatio === "4:5";
    const isLandscape = aspectRatio === "16:9";

    const titleFontSize = isLandscape ? "58px" : isPortrait ? "64px" : "56px";
    const codeSize = isLandscape ? "30px" : isPortrait ? "32px" : "28px";
    const optionFontSize = isLandscape ? "36px" : isPortrait ? "36px" : "32px";
    const logoPixelSize = isLandscape ? 300 : isPortrait ? 350 : 300;
    const padding = isLandscape ? "p-10" : isPortrait ? "p-8" : "p-6";

    const customCodeStyle = {
      ...codeStyle,
      'pre[class*="language-"]': {
        ...codeStyle['pre[class*="language-"]'],
        background: "transparent",
        margin: 0,
        padding: 0,
        fontSize: codeSize,
        lineHeight: "1.6",
        fontFamily: '"JetBrains Mono", "Fira Code", monospace',
      },
      'code[class*="language-"]': {
        ...codeStyle['code[class*="language-"]'],
        background: "transparent",
        fontFamily: '"JetBrains Mono", "Fira Code", monospace',
      },
    };

    const glassStyles = template.glassEffect
      ? {
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }
      : {};

    const neonStyles = template.neonGlow
      ? {
          textShadow: `0 0 20px ${template.titleColor}60, 0 0 40px ${template.titleColor}30`,
        }
      : {};

    return (
      <div
        ref={ref}
        className="relative overflow-hidden"
        style={{
          width: ratio.width,
          height: ratio.height,
          background: template.background,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          fontFamily:
            template.fontStyle === "monospace"
              ? '"JetBrains Mono", monospace'
              : '"Inter", sans-serif',
          '--padding-value': isLandscape ? '40px' : isPortrait ? '32px' : '24px',
        } as any}
        data-testid="preview-canvas"
      >
          {/* Background language logo - translucent */}
        <div
          className="absolute pointer-events-none"
          style={{
            top: isPortrait ? "2%" : "3%",
            right: isPortrait ? "2%" : "3%",
            width: `${logoPixelSize}px`,
            height: `${logoPixelSize}px`,
            opacity: 0.1,
          }}
        >
          <img
            src={selectedLanguage.icon}
            alt=""
            className="h-full w-full object-contain"
            crossOrigin="anonymous"
            style={{ 
              width: "100%", 
              height: "100%",
              filter: "grayscale(30%)",
            }}
          />
        </div>

        <div className={`absolute inset-0 flex flex-col ${padding}`} style={{ paddingTop: 'calc(var(--padding-value, 2rem) + 4.5rem)' }}>
          <div className="mb-12 text-center" style={{ ...neonStyles }}>
            <h2
              className="font-extrabold tracking-tight"
              style={{
                fontSize: titleFontSize,
                lineHeight: 1.1,
                color: template.titleColor,
                textShadow: template.neonGlow
                  ? `0 0 30px ${template.titleColor}50`
                  : undefined,
              }}
            >
              {title || "WHAT IS THE OUTPUT?"}
            </h2>
          </div>

          <div
            className="mb-8 flex-shrink-0 rounded-lg border-l-4 px-5 py-4"
            style={{
              background: template.codeBackground,
              borderLeftColor: template.codeBorder,
              color: template.codeTextColor,
              overflow: "hidden",
              maxHeight: isPortrait ? "45%" : isLandscape ? "40%" : "50%",
              ...glassStyles,
              ...(template.neonGlow
                ? {
                    boxShadow: `0 0 20px ${template.codeBorder}20`,
                  }
                : {}),
            }}
          >
            <SyntaxHighlighter
              language={selectedLanguage.code}
              style={customCodeStyle as any}
              showLineNumbers={false}
              wrapLines={true}
              wrapLongLines={true}
              customStyle={{
                background: "transparent",
                margin: 0,
                padding: 0,
                overflow: "hidden",
                wordBreak: "break-word",
                whiteSpace: "pre-wrap",
              }}
              codeTagProps={{
                style: {
                  color: template.codeTextColor,
                  fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                  wordBreak: "break-word",
                },
              }}
            >
              {code || "// Your code here"}
            </SyntaxHighlighter>
          </div>

          <div className="flex flex-col gap-4">
            {options.map((option) => (
              <div
                key={option.id}
                className="flex items-center gap-3 rounded-lg px-4 py-3"
                style={{
                  background: template.codeBackground,
                  border: `2px solid ${template.codeBorder}40`,
                  ...glassStyles,
                  ...(template.neonGlow
                    ? {
                        boxShadow: `0 0 10px ${template.codeBorder}15`,
                      }
                    : {}),
                }}
              >
                <span
                  className="font-bold flex-shrink-0"
                  style={{
                    fontSize: optionFontSize,
                    color: template.optionLetterColor,
                    ...(template.neonGlow
                      ? {
                          textShadow: `0 0 10px ${template.optionLetterColor}50`,
                        }
                      : {}),
                  }}
                >
                  {option.letter}.
                </span>
                <span
                  className="font-medium"
                  style={{
                    fontSize: optionFontSize,
                    color: template.optionColor,
                  }}
                >
                  {option.value || `Option ${option.letter}`}
                </span>
              </div>
            ))}
          </div>

          {showHandle && handle ? (
            <div className="mt-auto pt-4 text-center" style={{ color: template.handleColor }}>
              <span className="text-lg font-medium opacity-80">
                {handle}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    );
  },
);

PreviewCanvas.displayName = "PreviewCanvas";
